"""Pydantic schemas for Gemini-generated structured educational lessons."""

from typing import Literal
from pydantic import BaseModel, Field, field_validator


VisualType = Literal[
    "definition",
    "concept_illustration",
    "comparison",
    "flowchart",
    "steps",
    "code_example",
    "algorithm",
    "summary",
]


class LessonScene(BaseModel):
    scene_number: int = Field(..., ge=1, le=20)
    visual_type: VisualType
    heading: str = Field(..., min_length=2, max_length=140)
    narration_script: str = Field(..., min_length=15, max_length=1200)
    bullet_points: list[str] = Field(default_factory=list, max_length=6)
    example_text: str | None = Field(default=None, max_length=500)
    code_snippet: str | None = Field(default=None, max_length=1200)
    flow_steps: list[str] = Field(default_factory=list, max_length=8)
    comparison_left_title: str | None = Field(default=None, max_length=80)
    comparison_left_points: list[str] = Field(default_factory=list, max_length=5)
    comparison_right_title: str | None = Field(default=None, max_length=80)
    comparison_right_points: list[str] = Field(default_factory=list, max_length=5)
    page_reference: str | None = Field(default=None, max_length=40)


class GeneratedQuizQuestion(BaseModel):
    prompt: str = Field(..., min_length=5, max_length=400)
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_option_index: int = Field(..., ge=0, le=3)
    explanation: str = Field(..., min_length=5, max_length=500)

    @field_validator("options")
    @classmethod
    def validate_non_empty_options(cls, value: list[str]) -> list[str]:
        cleaned = [opt.strip() for opt in value]
        if len(cleaned) != 4 or any(not opt for opt in cleaned):
            raise ValueError("Each quiz question must have exactly 4 non-empty options.")
        return cleaned


class StructuredLessonPlan(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    topic: str = Field(..., min_length=2, max_length=120)
    summary: str = Field(..., min_length=10, max_length=800)
    learning_objectives: list[str] = Field(..., min_length=1, max_length=6)
    key_concepts: list[str] = Field(..., min_length=1, max_length=10)
    scenes: list[LessonScene] = Field(..., min_length=3, max_length=12)
    quiz_questions: list[GeneratedQuizQuestion] = Field(..., min_length=3, max_length=6)


# Unconstrained schema classes for Gemini response_schema compilation (avoids
# FSM "too many states for serving" 400 errors), followed by strict local
# validation via StructuredLessonPlan.model_validate().
class GeminiSceneSchema(BaseModel):
    scene_number: int
    visual_type: VisualType
    heading: str
    narration_script: str
    bullet_points: list[str] = Field(default_factory=list)
    example_text: str | None = None
    code_snippet: str | None = None
    flow_steps: list[str] = Field(default_factory=list)
    comparison_left_title: str | None = None
    comparison_left_points: list[str] = Field(default_factory=list)
    comparison_right_title: str | None = None
    comparison_right_points: list[str] = Field(default_factory=list)
    page_reference: str | None = None


class GeminiQuizQuestionSchema(BaseModel):
    prompt: str
    options: list[str]
    correct_option_index: int
    explanation: str


class GeminiLessonPlanSchema(BaseModel):
    title: str
    topic: str
    summary: str
    learning_objectives: list[str]
    key_concepts: list[str]
    scenes: list[GeminiSceneSchema]
    quiz_questions: list[GeminiQuizQuestionSchema]
