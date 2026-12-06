from __future__ import annotations

import math
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.schemas import (
    CourseItem,
    InteractionItem,
    MissingSkillItem,
    RecommendationResult,
    ScoreBreakdown,
)


class CourseRecommender:
    """
    Hybrid AI Course Recommendation Engine combining:
    1. Content-Based Filtering (TF-IDF + Cosine Similarity)
    2. Collaborative Filtering (User-Item Interaction Matrix + User-User Cosine Similarity)
    3. Career Skill-Gap Coverage Optimization
    4. Popularity / Quality Prior for cold-start robustness
    """

    @staticmethod
    def _build_course_text(course: CourseItem) -> str:
        # Repeat title and skills so domain skills carry higher TF-IDF weight
        skills_text = " ".join(course.skills)
        tags_text = " ".join(course.tags)
        return " ".join(
            [
                course.title,
                course.title,
                skills_text,
                skills_text,
                skills_text,
                course.category,
                course.category,
                course.level,
                tags_text,
                course.shortDescription,
                course.description,
            ]
        ).strip()

    def _build_tfidf_matrix(
        self, courses: List[CourseItem]
    ) -> Tuple[pd.DataFrame, TfidfVectorizer, np.ndarray]:
        df = pd.DataFrame(
            [
                {
                    "id": c.id,
                    "title": c.title,
                    "category": c.category,
                    "level": c.level,
                    "skills": [s.lower() for s in c.skills],
                    "skills_raw": c.skills,
                    "avgRating": c.avgRating,
                    "enrollmentCount": c.enrollmentCount,
                    "document": self._build_course_text(c),
                }
                for c in courses
            ]
        )
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            max_features=5000,
            sublinear_tf=True,
        )
        try:
            tfidf_matrix = vectorizer.fit_transform(df["document"])
        except ValueError:
            # Fallback if all documents contain only stop words or minimal tokens
            vectorizer = TfidfVectorizer(
                stop_words=None,
                token_pattern=r"(?u)\b\w+\b",
                max_features=5000,
            )
            docs = [doc if doc.strip() else "course" for doc in df["document"].tolist()]
            tfidf_matrix = vectorizer.fit_transform(docs)
        return df, vectorizer, tfidf_matrix

    @staticmethod
    def _normalize_vector(arr: np.ndarray) -> np.ndarray:
        if arr.size == 0:
            return arr
        max_val = float(np.max(arr))
        if max_val <= 1e-9:
            return np.zeros_like(arr, dtype=float)
        return np.clip(arr / max_val, 0.0, 1.0)

    @staticmethod
    def _interaction_weight(item: InteractionItem) -> float:
        weight = 1.0
        weight += (max(0.0, min(100.0, item.progressPercent)) / 100.0) * 2.0
        if item.quizPassed:
            weight += 1.0
        if item.completed:
            weight += 0.5
        if item.rating is not None and item.rating > 0:
            weight += (item.rating / 5.0) * 2.0
        return weight

    def _compute_popularity_scores(self, df: pd.DataFrame) -> np.ndarray:
        ratings = np.clip(df["avgRating"].to_numpy(dtype=float) / 5.0, 0.0, 1.0)
        enrollments = np.log1p(np.maximum(0.0, df["enrollmentCount"].to_numpy(dtype=float)))
        enrollments_norm = self._normalize_vector(enrollments)
        return 0.6 * ratings + 0.4 * enrollments_norm

    def _compute_collaborative_scores(
        self,
        user_id: str,
        course_ids: List[str],
        interactions: List[InteractionItem],
    ) -> Tuple[np.ndarray, bool]:
        """
        Builds a user-item interaction matrix with Pandas & NumPy, computes user-user
        cosine similarity, and predicts affinity scores for candidate courses.
        Returns (scores_array, has_collaborative_signal).
        """
        n_courses = len(course_ids)
        if not interactions or n_courses == 0:
            return np.zeros(n_courses, dtype=float), False

        rows = [
            {
                "userId": inter.userId,
                "courseId": inter.courseId,
                "weight": self._interaction_weight(inter),
            }
            for inter in interactions
        ]
        inter_df = pd.DataFrame(rows)
        pivot = inter_df.pivot_table(
            index="userId",
            columns="courseId",
            values="weight",
            aggfunc="max",
            fill_value=0.0,
        )

        # Ensure all catalog courses exist as columns in consistent order
        pivot = pivot.reindex(columns=course_ids, fill_value=0.0)

        if user_id not in pivot.index or pivot.shape[0] < 2:
            return np.zeros(n_courses, dtype=float), False

        matrix = pivot.to_numpy(dtype=float)
        user_idx = int(pivot.index.get_loc(user_id))

        sim_matrix = cosine_similarity(matrix)
        user_sims = sim_matrix[user_idx].copy()
        user_sims[user_idx] = 0.0

        sim_sum = float(np.sum(np.maximum(0.0, user_sims)))
        if sim_sum <= 1e-9:
            return np.zeros(n_courses, dtype=float), False

        positive_sims = np.maximum(0.0, user_sims)
        predicted = (positive_sims @ matrix) / sim_sum
        # Zero out already-enrolled courses before normalization so candidate scores
        # are not compressed by the user's own enrolled courses.
        already_enrolled_mask = matrix[user_idx] > 0
        predicted[already_enrolled_mask] = 0.0
        return self._normalize_vector(predicted), True

    def _compute_content_scores(
        self,
        user_id: str,
        user_skills: List[str],
        missing_career_skills: List[MissingSkillItem],
        df: pd.DataFrame,
        vectorizer: TfidfVectorizer,
        tfidf_matrix,
        interactions: List[InteractionItem],
    ) -> Tuple[np.ndarray, List[str]]:
        course_id_to_idx = {cid: idx for idx, cid in enumerate(df["id"].tolist())}
        user_interactions = [i for i in interactions if i.userId == user_id and i.courseId in course_id_to_idx]

        profile_vec = None
        top_interacted_titles: List[str] = []

        if user_interactions:
            sorted_inter = sorted(
                user_interactions,
                key=lambda x: self._interaction_weight(x),
                reverse=True,
            )
            top_interacted_titles = [
                str(df.iloc[course_id_to_idx[i.courseId]]["title"])
                for i in sorted_inter[:2]
            ]
            weights = np.array([self._interaction_weight(i) for i in user_interactions], dtype=float)
            indices = [course_id_to_idx[i.courseId] for i in user_interactions]
            weighted_vecs = tfidf_matrix[indices].multiply(weights[:, np.newaxis])
            profile_vec = np.asarray(weighted_vecs.sum(axis=0)) / float(np.sum(weights))

        # Incorporate explicit user skills + target career missing skills
        query_terms = list(user_skills) + [m.name for m in missing_career_skills]
        skill_vec = None
        if query_terms:
            skill_vec = np.asarray(vectorizer.transform([" ".join(query_terms)]).toarray())

        if profile_vec is not None and skill_vec is not None:
            combined_profile = 0.70 * profile_vec + 0.30 * skill_vec
        elif profile_vec is not None:
            combined_profile = profile_vec
        elif skill_vec is not None:
            combined_profile = skill_vec
        else:
            return np.zeros(len(df), dtype=float), []

        sims = cosine_similarity(combined_profile, tfidf_matrix).flatten()
        sims = np.maximum(0.0, sims)
        for inter in user_interactions:
            sims[course_id_to_idx[inter.courseId]] = 0.0
        return self._normalize_vector(sims), top_interacted_titles

    def _compute_skill_gap_scores(
        self,
        missing_skills: List[MissingSkillItem],
        df: pd.DataFrame,
        vectorizer: TfidfVectorizer,
        tfidf_matrix,
    ) -> Tuple[np.ndarray, List[List[str]], np.ndarray]:
        n = len(df)
        if not missing_skills or n == 0:
            return np.zeros(n, dtype=float), [[] for _ in range(n)], np.zeros(n, dtype=float)

        missing_weights: Dict[str, Tuple[float, str]] = {}
        total_weight = 0.0
        for item in missing_skills:
            importance_mult = 2.0 if item.importance.upper() == "CORE" else 1.0
            w = importance_mult * max(1, item.gap)
            missing_weights[item.name.lower()] = (w, item.name)
            total_weight += w

        exact_scores = np.zeros(n, dtype=float)
        closure_percents = np.zeros(n, dtype=float)
        covered_list: List[List[str]] = []

        for idx, course_skills in enumerate(df["skills"].tolist()):
            course_skill_set = set(course_skills)
            matched_weight = 0.0
            covered_names: List[str] = []
            for lower_name, (w, orig_name) in missing_weights.items():
                if lower_name in course_skill_set:
                    matched_weight += w
                    covered_names.append(orig_name)
            exact_scores[idx] = matched_weight / total_weight if total_weight > 0 else 0.0
            closure_percents[idx] = round((matched_weight / total_weight) * 100.0, 1) if total_weight > 0 else 0.0
            covered_list.append(covered_names)

        # Semantic similarity between missing skill names and course TF-IDF text
        missing_query = " ".join([m.name for m in missing_skills])
        query_vec = vectorizer.transform([missing_query])
        semantic_scores = self._normalize_vector(
            np.maximum(0.0, cosine_similarity(query_vec, tfidf_matrix).flatten())
        )

        combined = 0.75 * self._normalize_vector(exact_scores) + 0.25 * semantic_scores
        return self._normalize_vector(combined), covered_list, closure_percents

    def recommend_similar(
        self, course_id: str, courses: List[CourseItem], top_n: int = 4
    ) -> List[RecommendationResult]:
        if len(courses) < 2:
            return []

        df, _, tfidf_matrix = self._build_tfidf_matrix(courses)
        id_list = df["id"].tolist()
        if course_id not in id_list:
            return []

        target_idx = id_list.index(course_id)
        target_skills = set(df.iloc[target_idx]["skills"])
        target_category = df.iloc[target_idx]["category"]
        target_title = df.iloc[target_idx]["title"]

        sim_scores = cosine_similarity(tfidf_matrix[target_idx], tfidf_matrix).flatten()
        pop_scores = self._compute_popularity_scores(df)

        results: List[RecommendationResult] = []
        for idx, cid in enumerate(id_list):
            if idx == target_idx:
                continue
            cand_skills = set(df.iloc[idx]["skills"])
            shared = sorted(
                [
                    raw
                    for raw in df.iloc[idx]["skills_raw"]
                    if raw.lower() in target_skills
                ]
            )
            skill_overlap = (
                len(target_skills & cand_skills) / max(1, len(target_skills | cand_skills))
            )
            same_cat_bonus = 0.10 if df.iloc[idx]["category"] == target_category else 0.0
            blended = min(1.0, 0.75 * float(sim_scores[idx]) + 0.15 * skill_overlap + same_cat_bonus)

            reasons: List[str] = []
            if shared:
                reasons.append(f"Shares key skills: {', '.join(shared[:3])}")
            if df.iloc[idx]["category"] == target_category:
                reasons.append(f"Same track: {target_category}")
            if not reasons:
                reasons.append(f"Semantically related to {target_title}")

            results.append(
                RecommendationResult(
                    courseId=cid,
                    score=round(blended * 100.0, 1),
                    breakdown=ScoreBreakdown(
                        contentScore=round(float(sim_scores[idx]) * 100.0, 1),
                        collaborativeScore=0.0,
                        skillGapScore=0.0,
                        popularityScore=round(float(pop_scores[idx]) * 100.0, 1),
                    ),
                    reasons=reasons,
                    coveredMissingSkills=[],
                    gapClosurePercent=0.0,
                )
            )

        results.sort(key=lambda r: r.score, reverse=True)
        return results[:top_n]

    def recommend_personalized(
        self,
        user_id: str,
        user_skills: List[str],
        missing_career_skills: List[MissingSkillItem],
        courses: List[CourseItem],
        interactions: List[InteractionItem],
        top_n: int = 6,
    ) -> Tuple[str, List[RecommendationResult]]:
        if not courses:
            return "hybrid-empty", []

        df, vectorizer, tfidf_matrix = self._build_tfidf_matrix(courses)
        course_ids = df["id"].tolist()
        enrolled_ids = {i.courseId for i in interactions if i.userId == user_id}

        content_scores, top_titles = self._compute_content_scores(
            user_id, user_skills, missing_career_skills, df, vectorizer, tfidf_matrix, interactions
        )
        collab_scores, has_collab = self._compute_collaborative_scores(
            user_id, course_ids, interactions
        )
        skill_gap_scores, covered_list, closure_percents = self._compute_skill_gap_scores(
            missing_career_skills, df, vectorizer, tfidf_matrix
        )
        pop_scores = self._compute_popularity_scores(df)

        has_missing = len(missing_career_skills) > 0
        if has_collab:
            algorithm = "hybrid-tfidf-collaborative-skillgap"
            w_content, w_collab, w_gap, w_pop = (
                (0.40, 0.35, 0.15, 0.10) if has_missing else (0.50, 0.40, 0.0, 0.10)
            )
        else:
            algorithm = "hybrid-coldstart-tfidf-skillgap"
            w_content, w_collab, w_gap, w_pop = (
                (0.50, 0.0, 0.30, 0.20) if has_missing else (0.70, 0.0, 0.0, 0.30)
            )

        results: List[RecommendationResult] = []
        for idx, cid in enumerate(course_ids):
            if cid in enrolled_ids:
                continue

            c_score = float(content_scores[idx])
            cf_score = float(collab_scores[idx])
            sg_score = float(skill_gap_scores[idx])
            p_score = float(pop_scores[idx])

            final = w_content * c_score + w_collab * cf_score + w_gap * sg_score + w_pop * p_score
            # Map to intuitive 45-99% match scale while preserving exact ranking
            display_score = round(min(99.0, max(15.0, final * 100.0)), 1)

            reasons: List[str] = []
            if covered_list[idx]:
                reasons.append(f"Closes career skill gaps: {', '.join(covered_list[idx][:3])}")
            if has_collab and cf_score >= 0.45:
                reasons.append("Popular among learners with similar learning paths")
            if c_score >= 0.45 and top_titles:
                reasons.append(f"Matches your interest in {top_titles[0]}")
            elif c_score >= 0.45 and user_skills:
                reasons.append("Aligns closely with your current skill profile")
            if not reasons:
                reasons.append("Top-rated course in our catalog")

            results.append(
                RecommendationResult(
                    courseId=cid,
                    score=display_score,
                    breakdown=ScoreBreakdown(
                        contentScore=round(c_score * 100.0, 1),
                        collaborativeScore=round(cf_score * 100.0, 1),
                        skillGapScore=round(sg_score * 100.0, 1),
                        popularityScore=round(p_score * 100.0, 1),
                    ),
                    reasons=reasons,
                    coveredMissingSkills=covered_list[idx],
                    gapClosurePercent=float(closure_percents[idx]),
                )
            )

        results.sort(key=lambda r: r.score, reverse=True)
        return algorithm, results[:top_n]

    def recommend_for_skill_gap(
        self,
        career_title: str,
        current_skills: List[str],
        missing_skills: List[MissingSkillItem],
        enrolled_course_ids: List[str],
        courses: List[CourseItem],
        top_n: int = 6,
    ) -> List[RecommendationResult]:
        if not courses:
            return []

        df, vectorizer, tfidf_matrix = self._build_tfidf_matrix(courses)
        enrolled_set = set(enrolled_course_ids)
        skill_gap_scores, covered_list, closure_percents = self._compute_skill_gap_scores(
            missing_skills, df, vectorizer, tfidf_matrix
        )
        pop_scores = self._compute_popularity_scores(df)

        # Also score career title + missing skills semantic relevance
        career_query = f"{career_title} " + " ".join([m.name for m in missing_skills])
        career_vec = vectorizer.transform([career_query])
        career_sims = self._normalize_vector(
            np.maximum(0.0, cosine_similarity(career_vec, tfidf_matrix).flatten())
        )

        results: List[RecommendationResult] = []
        for idx, cid in enumerate(df["id"].tolist()):
            if cid in enrolled_set:
                continue

            sg = float(skill_gap_scores[idx])
            cs = float(career_sims[idx])
            ps = float(pop_scores[idx])

            # Prioritize courses that directly cover missing skills
            covered = covered_list[idx]
            direct_bonus = 0.15 if covered else 0.0
            final = min(1.0, 0.65 * sg + 0.25 * cs + 0.10 * ps + direct_bonus)

            reasons: List[str] = []
            if covered:
                reasons.append(f"Directly teaches missing skills: {', '.join(covered[:4])}")
            if closure_percents[idx] > 0:
                reasons.append(f"Closes {closure_percents[idx]}% of your {career_title} skill gap")
            if not reasons:
                reasons.append(f"Strengthens foundational knowledge for {career_title}")

            results.append(
                RecommendationResult(
                    courseId=cid,
                    score=round(min(99.0, final * 100.0), 1),
                    breakdown=ScoreBreakdown(
                        contentScore=round(cs * 100.0, 1),
                        collaborativeScore=0.0,
                        skillGapScore=round(sg * 100.0, 1),
                        popularityScore=round(ps * 100.0, 1),
                    ),
                    reasons=reasons,
                    coveredMissingSkills=covered,
                    gapClosurePercent=float(closure_percents[idx]),
                )
            )

        results.sort(key=lambda r: (len(r.coveredMissingSkills) > 0, r.score), reverse=True)
        return results[:top_n]

    def recommend_content_based(
        self,
        user_id: str,
        user_skills: List[str],
        missing_career_skills: List[MissingSkillItem],
        courses: List[CourseItem],
        interactions: List[InteractionItem],
        top_n: int = 6,
    ) -> List[RecommendationResult]:
        if not courses:
            return []

        df, vectorizer, tfidf_matrix = self._build_tfidf_matrix(courses)
        course_ids = df["id"].tolist()
        enrolled_ids = {i.courseId for i in interactions if i.userId == user_id}

        content_scores, top_titles = self._compute_content_scores(
            user_id, user_skills, missing_career_skills, df, vectorizer, tfidf_matrix, interactions
        )
        pop_scores = self._compute_popularity_scores(df)

        results: List[RecommendationResult] = []
        for idx, cid in enumerate(course_ids):
            if cid in enrolled_ids:
                continue
            c_score = float(content_scores[idx])
            p_score = float(pop_scores[idx])
            blended = 0.85 * c_score + 0.15 * p_score

            reasons: List[str] = []
            if top_titles and c_score >= 0.35:
                reasons.append(f"Similar content to {top_titles[0]}")
            elif user_skills and c_score >= 0.35:
                reasons.append("Matches your skill profile via TF-IDF similarity")
            else:
                reasons.append("Recommended based on course content relevance")

            results.append(
                RecommendationResult(
                    courseId=cid,
                    score=round(min(99.0, max(10.0, blended * 100.0)), 1),
                    breakdown=ScoreBreakdown(
                        contentScore=round(c_score * 100.0, 1),
                        collaborativeScore=0.0,
                        skillGapScore=0.0,
                        popularityScore=round(p_score * 100.0, 1),
                    ),
                    reasons=reasons,
                    coveredMissingSkills=[],
                    gapClosurePercent=0.0,
                )
            )

        results.sort(key=lambda r: r.score, reverse=True)
        return results[:top_n]

    def recommend_collaborative(
        self,
        user_id: str,
        courses: List[CourseItem],
        interactions: List[InteractionItem],
        top_n: int = 6,
    ) -> List[RecommendationResult]:
        if not courses:
            return []

        df, _, _ = self._build_tfidf_matrix(courses)
        course_ids = df["id"].tolist()
        enrolled_ids = {i.courseId for i in interactions if i.userId == user_id}

        collab_scores, has_collab = self._compute_collaborative_scores(
            user_id, course_ids, interactions
        )
        pop_scores = self._compute_popularity_scores(df)

        results: List[RecommendationResult] = []
        for idx, cid in enumerate(course_ids):
            if cid in enrolled_ids:
                continue
            cf_score = float(collab_scores[idx])
            p_score = float(pop_scores[idx])
            blended = (0.85 * cf_score + 0.15 * p_score) if has_collab else p_score

            reasons = (
                ["Taken and rated highly by learners with similar enrollments"]
                if has_collab and cf_score >= 0.3
                else ["Popular among learners (cold-start collaborative fallback)"]
            )

            results.append(
                RecommendationResult(
                    courseId=cid,
                    score=round(min(99.0, max(10.0, blended * 100.0)), 1),
                    breakdown=ScoreBreakdown(
                        contentScore=0.0,
                        collaborativeScore=round(cf_score * 100.0, 1),
                        skillGapScore=0.0,
                        popularityScore=round(p_score * 100.0, 1),
                    ),
                    reasons=reasons,
                    coveredMissingSkills=[],
                    gapClosurePercent=0.0,
                )
            )

        results.sort(key=lambda r: r.score, reverse=True)
        return results[:top_n]
