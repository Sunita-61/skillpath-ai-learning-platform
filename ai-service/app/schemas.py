from typing import List, Optional
from pydantic import BaseModel, Field


class CourseItem(BaseModel):
    id: str
    title: str
    shortDescription: str = ""
    description: str = ""
    category: str = ""
    level: str = "BEGINNER"
    tags: List[str] = Field(default_factory=list)
    skills: List[str] = Field(default_factory=list)
    avgRating: float = 0.0
    enrollmentCount: int = 0


class InteractionItem(BaseModel):
    userId: str
    courseId: str
    progressPercent: float = 0.0
    rating: Optional[float] = None
    quizPassed: bool = False
    completed: bool = False


class MissingSkillItem(BaseModel):
    name: str
    importance: str = "CORE"  # CORE | RECOMMENDED
    gap: int = 3


class ScoreBreakdown(BaseModel):
    contentScore: float = 0.0
    collaborativeScore: float = 0.0
    skillGapScore: float = 0.0
    popularityScore: float = 0.0


class RecommendationResult(BaseModel):
    courseId: str
    score: float
    breakdown: ScoreBreakdown
    reasons: List[str] = Field(default_factory=list)
    coveredMissingSkills: List[str] = Field(default_factory=list)
    gapClosurePercent: float = 0.0


class SimilarRequest(BaseModel):
    courseId: str
    courses: List[CourseItem]
    topN: int = Field(default=4, ge=1, le=20)


class PersonalizedRequest(BaseModel):
    userId: str
    userSkills: List[str] = Field(default_factory=list)
    missingCareerSkills: List[MissingSkillItem] = Field(default_factory=list)
    courses: List[CourseItem]
    interactions: List[InteractionItem] = Field(default_factory=list)
    topN: int = Field(default=6, ge=1, le=20)


class SkillGapRequest(BaseModel):
    careerTitle: str
    currentSkills: List[str] = Field(default_factory=list)
    missingSkills: List[MissingSkillItem] = Field(default_factory=list)
    enrolledCourseIds: List[str] = Field(default_factory=list)
    courses: List[CourseItem]
    topN: int = Field(default=6, ge=1, le=20)


class RecommendationResponse(BaseModel):
    algorithm: str
    recommendations: List[RecommendationResult]
