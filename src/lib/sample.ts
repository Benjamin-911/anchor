import { createCourse } from "./logic";
import type { Course } from "./types";

/**
 * A real WASSCE Biology syllabus outline, ordered the way it is usually taught.
 * Used for the "try the sample" path so a visitor can walk the whole app in a
 * minute without pasting anything.
 */
export const SAMPLE_COURSE_TITLE = "WASSCE Biology";

export const SAMPLE_TOPICS = [
  "Cell structure and organisation",
  "Cell cycle and cell division",
  "Enzymes",
  "Nutrition in plants: photosynthesis",
  "Nutrition in animals: digestion",
  "Transport in plants",
  "Transport in animals: the circulatory system",
  "Respiration",
  "Excretion and homeostasis",
  "Nervous coordination",
  "Hormonal coordination",
  "Reproduction in plants",
  "Reproduction in animals",
  "Growth and development",
  "Genetics and heredity",
  "Ecology and ecosystems",
];

export function createSampleCourse(): Course {
  return createCourse(SAMPLE_COURSE_TITLE, SAMPLE_TOPICS);
}
