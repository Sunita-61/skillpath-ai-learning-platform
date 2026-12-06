from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

SAMPLE_COURSES = [
    {
        "id": "c-react",
        "title": "Modern React & Next.js Mastery",
        "shortDescription": "Build responsive web apps with React, Next.js, and TypeScript.",
        "description": "Deep dive into React hooks, Next.js App Router, Tailwind CSS, and state management.",
        "category": "Web Development",
        "level": "INTERMEDIATE",
        "tags": ["react", "nextjs", "frontend"],
        "skills": ["React", "Next.js", "TypeScript", "Tailwind CSS"],
        "avgRating": 4.8,
        "enrollmentCount": 240,
    },
    {
        "id": "c-nest",
        "title": "Scalable Backend APIs with NestJS & PostgreSQL",
        "shortDescription": "Design enterprise REST APIs with NestJS, Prisma, and PostgreSQL.",
        "description": "Learn TypeScript backend architecture, JWT auth, RBAC, and relational databases.",
        "category": "Web Development",
        "level": "INTERMEDIATE",
        "tags": ["nestjs", "backend", "postgresql"],
        "skills": ["NestJS", "Node.js", "TypeScript", "PostgreSQL", "REST APIs"],
        "avgRating": 4.9,
        "enrollmentCount": 195,
    },
    {
        "id": "c-docker",
        "title": "Docker & Kubernetes for Production",
        "shortDescription": "Containerize and orchestrate microservices with Docker and Kubernetes.",
        "description": "Master Dockerfiles, Docker Compose, Kubernetes pods, CI/CD pipelines, and Linux.",
        "category": "Cloud & DevOps",
        "level": "INTERMEDIATE",
        "tags": ["docker", "kubernetes", "devops"],
        "skills": ["Docker", "Kubernetes", "CI/CD", "Linux"],
        "avgRating": 4.7,
        "enrollmentCount": 180,
    },
    {
        "id": "c-ml",
        "title": "Applied Machine Learning with Python & Scikit-Learn",
        "shortDescription": "Build predictive ML models using Python, Pandas, NumPy, and Scikit-Learn.",
        "description": "Regression, classification, TF-IDF, recommendation systems, and model evaluation.",
        "category": "AI & Machine Learning",
        "level": "INTERMEDIATE",
        "tags": ["python", "ml", "scikit-learn"],
        "skills": ["Python", "Machine Learning", "Pandas", "Scikit-Learn"],
        "avgRating": 4.9,
        "enrollmentCount": 310,
    },
    {
        "id": "c-dl",
        "title": "Deep Learning & Neural Networks in Python",
        "shortDescription": "Train neural networks for NLP and computer vision using Python.",
        "description": "Backpropagation, CNNs, Transformers, PyTorch, and machine learning pipelines.",
        "category": "AI & Machine Learning",
        "level": "ADVANCED",
        "tags": ["deep-learning", "python", "ai"],
        "skills": ["Python", "Deep Learning", "Machine Learning"],
        "avgRating": 4.8,
        "enrollmentCount": 160,
    },
]


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "tfidf-cosine-similarity" in body["algorithms"]


def test_similar_courses_tfidf():
    res = client.post(
        "/recommend/similar",
        json={"courseId": "c-ml", "courses": SAMPLE_COURSES, "topN": 3},
    )
    assert res.status_code == 200
    data = res.json()
    recs = data["recommendations"]
    assert len(recs) == 3
    # Deep Learning shares Python + Machine Learning + AI & ML category -> must rank #1
    assert recs[0]["courseId"] == "c-dl"
    assert all(r["courseId"] != "c-ml" for r in recs)


def test_personalized_hybrid_with_collaborative_signal():
    interactions = [
        # Target user u1 completed React
        {"userId": "u1", "courseId": "c-react", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True},
        # Peer u2 and u3 also loved React AND took NestJS + Docker
        {"userId": "u2", "courseId": "c-react", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True},
        {"userId": "u2", "courseId": "c-nest", "progressPercent": 90, "rating": 5, "quizPassed": True, "completed": False},
        {"userId": "u3", "courseId": "c-react", "progressPercent": 80, "rating": 4, "quizPassed": True, "completed": False},
        {"userId": "u3", "courseId": "c-nest", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True},
    ]
    res = client.post(
        "/recommend/personalized",
        json={
            "userId": "u1",
            "userSkills": ["React", "TypeScript"],
            "missingCareerSkills": [
                {"name": "NestJS", "importance": "CORE", "gap": 3},
                {"name": "Docker", "importance": "CORE", "gap": 3},
            ],
            "courses": SAMPLE_COURSES,
            "interactions": interactions,
            "topN": 3,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["algorithm"] == "hybrid-tfidf-collaborative-skillgap"
    recs = body["recommendations"]
    assert len(recs) == 3
    # Already enrolled c-react must be excluded
    assert all(r["courseId"] != "c-react" for r in recs)
    # c-nest has strong collaborative + content + skill-gap signal -> must be #1
    assert recs[0]["courseId"] == "c-nest"
    assert recs[0]["breakdown"]["collaborativeScore"] > 0


def test_personalized_cold_start():
    res = client.post(
        "/recommend/personalized",
        json={
            "userId": "brand-new-user",
            "userSkills": ["Python"],
            "missingCareerSkills": [{"name": "Machine Learning", "importance": "CORE", "gap": 4}],
            "courses": SAMPLE_COURSES,
            "interactions": [],
            "topN": 3,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["algorithm"] == "hybrid-coldstart-tfidf-skillgap"
    assert body["recommendations"][0]["courseId"] in ("c-ml", "c-dl")


def test_skill_gap_recommendations():
    res = client.post(
        "/recommend/skill-gap",
        json={
            "careerTitle": "Cloud & DevOps Architect",
            "currentSkills": ["TypeScript"],
            "missingSkills": [
                {"name": "Docker", "importance": "CORE", "gap": 4},
                {"name": "Kubernetes", "importance": "CORE", "gap": 4},
                {"name": "CI/CD", "importance": "RECOMMENDED", "gap": 3},
            ],
            "enrolledCourseIds": ["c-react"],
            "courses": SAMPLE_COURSES,
            "topN": 3,
        },
    )
    assert res.status_code == 200
    recs = res.json()["recommendations"]
    assert recs[0]["courseId"] == "c-docker"
    assert set(recs[0]["coveredMissingSkills"]) >= {"Docker", "Kubernetes", "CI/CD"}
    assert recs[0]["gapClosurePercent"] == 100.0


def test_content_based_endpoint():
    res = client.post(
        "/recommend/content-based",
        json={
            "userId": "u-content",
            "userSkills": ["Python", "Scikit-Learn", "Machine Learning"],
            "missingCareerSkills": [],
            "courses": SAMPLE_COURSES,
            "interactions": [
                {"userId": "u-content", "courseId": "c-ml", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True}
            ],
            "topN": 3,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["algorithm"] == "content-based-tfidf-cosine"
    recs = body["recommendations"]
    assert all(r["courseId"] != "c-ml" for r in recs)
    assert recs[0]["courseId"] == "c-dl"
    assert recs[0]["breakdown"]["contentScore"] > 0


def test_collaborative_endpoint():
    interactions = [
        {"userId": "u1", "courseId": "c-react", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True},
        {"userId": "u2", "courseId": "c-react", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True},
        {"userId": "u2", "courseId": "c-docker", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True},
        {"userId": "u3", "courseId": "c-react", "progressPercent": 90, "rating": 4, "quizPassed": True, "completed": False},
        {"userId": "u3", "courseId": "c-docker", "progressPercent": 85, "rating": 5, "quizPassed": True, "completed": False},
    ]
    res = client.post(
        "/recommend/collaborative",
        json={
            "userId": "u1",
            "userSkills": [],
            "missingCareerSkills": [],
            "courses": SAMPLE_COURSES,
            "interactions": interactions,
            "topN": 3,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["algorithm"] == "user-item-collaborative-filtering"
    recs = body["recommendations"]
    assert recs[0]["courseId"] == "c-docker"
    assert recs[0]["breakdown"]["collaborativeScore"] > 0


def test_hybrid_endpoint_alias():
    res = client.post(
        "/recommend/hybrid",
        json={
            "userId": "u-hybrid",
            "userSkills": ["TypeScript", "React"],
            "missingCareerSkills": [{"name": "PostgreSQL", "importance": "CORE", "gap": 3}],
            "courses": SAMPLE_COURSES,
            "interactions": [],
            "topN": 3,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["recommendations"][0]["courseId"] == "c-nest"


def test_stopword_only_catalog_does_not_crash():
    minimal_courses = [
        {"id": "m1", "title": "The and of", "shortDescription": "in on at", "description": "a an the", "category": "the", "level": "BEGINNER", "tags": [], "skills": [], "avgRating": 4.5, "enrollmentCount": 5},
        {"id": "m2", "title": "To be or", "shortDescription": "for with", "description": "by from", "category": "and", "level": "BEGINNER", "tags": [], "skills": [], "avgRating": 4.2, "enrollmentCount": 3},
    ]
    res = client.post(
        "/recommend/similar",
        json={"courseId": "m1", "courses": minimal_courses, "topN": 1},
    )
    assert res.status_code == 200
    assert len(res.json()["recommendations"]) == 1


def test_collaborative_candidate_normalization_not_compressed():
    interactions = [
        {"userId": "u1", "courseId": "c-react", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True},
        {"userId": "u2", "courseId": "c-react", "progressPercent": 100, "rating": 5, "quizPassed": True, "completed": True},
        {"userId": "u2", "courseId": "c-nest", "progressPercent": 60, "rating": 4, "quizPassed": False, "completed": False},
    ]
    res = client.post(
        "/recommend/collaborative",
        json={
            "userId": "u1",
            "userSkills": [],
            "missingCareerSkills": [],
            "courses": SAMPLE_COURSES,
            "interactions": interactions,
            "topN": 2,
        },
    )
    assert res.status_code == 200
    top = res.json()["recommendations"][0]
    assert top["courseId"] == "c-nest"
    # Because already-enrolled c-react is masked before normalization, best un-enrolled candidate reaches 100.0
    assert top["breakdown"]["collaborativeScore"] == 100.0
