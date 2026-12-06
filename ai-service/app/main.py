import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.recommender import CourseRecommender
from app.schemas import (
    PersonalizedRequest,
    RecommendationResponse,
    SimilarRequest,
    SkillGapRequest,
)

app = FastAPI(
    title="SkillPath AI Recommendation Microservice",
    description="Hybrid TF-IDF, Cosine Similarity, Collaborative Filtering, and Career Skill-Gap Course Recommendation Engine",
    version="1.0.0",
)

_allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:4000,http://localhost:3000,http://127.0.0.1:4000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

recommender = CourseRecommender()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "skillpath-ai-recommender",
        "algorithms": [
            "tfidf-cosine-similarity",
            "content-based-tfidf",
            "user-item-collaborative-filtering",
            "hybrid-personalized",
            "career-skill-gap-optimizer",
        ],
    }


@app.post("/recommend/similar", response_model=RecommendationResponse)
def recommend_similar(payload: SimilarRequest):
    recs = recommender.recommend_similar(
        course_id=payload.courseId,
        courses=payload.courses,
        top_n=payload.topN,
    )
    return RecommendationResponse(
        algorithm="tfidf-cosine-similarity",
        recommendations=recs,
    )


@app.post("/recommend/content-based", response_model=RecommendationResponse)
def recommend_content_based(payload: PersonalizedRequest):
    recs = recommender.recommend_content_based(
        user_id=payload.userId,
        user_skills=payload.userSkills,
        missing_career_skills=payload.missingCareerSkills,
        courses=payload.courses,
        interactions=payload.interactions,
        top_n=payload.topN,
    )
    return RecommendationResponse(
        algorithm="content-based-tfidf-cosine",
        recommendations=recs,
    )


@app.post("/recommend/collaborative", response_model=RecommendationResponse)
def recommend_collaborative(payload: PersonalizedRequest):
    recs = recommender.recommend_collaborative(
        user_id=payload.userId,
        courses=payload.courses,
        interactions=payload.interactions,
        top_n=payload.topN,
    )
    return RecommendationResponse(
        algorithm="user-item-collaborative-filtering",
        recommendations=recs,
    )


@app.post("/recommend/personalized", response_model=RecommendationResponse)
@app.post("/recommend/hybrid", response_model=RecommendationResponse)
def recommend_personalized(payload: PersonalizedRequest):
    algorithm, recs = recommender.recommend_personalized(
        user_id=payload.userId,
        user_skills=payload.userSkills,
        missing_career_skills=payload.missingCareerSkills,
        courses=payload.courses,
        interactions=payload.interactions,
        top_n=payload.topN,
    )
    return RecommendationResponse(
        algorithm=algorithm,
        recommendations=recs,
    )


@app.post("/recommend/skill-gap", response_model=RecommendationResponse)
def recommend_skill_gap(payload: SkillGapRequest):
    recs = recommender.recommend_for_skill_gap(
        career_title=payload.careerTitle,
        current_skills=payload.currentSkills,
        missing_skills=payload.missingSkills,
        enrolled_course_ids=payload.enrolledCourseIds,
        courses=payload.courses,
        top_n=payload.topN,
    )
    return RecommendationResponse(
        algorithm="career-skill-gap-tfidf-coverage",
        recommendations=recs,
    )
