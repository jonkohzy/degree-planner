# Degree Planner — NUS Computer Science AY2025/26

This degree planner is a personal side project, a browser-local planner for the NUS **Bachelor of Computing (Honours) in Computer Science**.

It includes only the two views needed for degree planning:

- **Planner:** place courses across eight semesters, move them, and mark them completed. Each selected course has expandable prerequisite and preclusion lists of individual modules available in the planner (including manually added ones). The NUSMods link provides full conditions, including prerequisite alternatives and minimum grades. Each section's expanded state is saved with the course. Lookups use the current academic year first, with older catalogues as a fallback; missing information is not treated as having no requirements.
- **Requirements:** see live progress for the Common Curriculum, CS Programme Requirements, focus areas, Industry Experience, Unrestricted Electives, and the 160-unit minimum.

The mappings that commonly disappear in generic planners are explicit here:

- `CDE2501`, `EG2501`, and `HSS1000`: Singapore Studies + Interdisciplinary.
- `HSA1000`: Cultures & Connections + Interdisciplinary.
- `CP3107` and `CP3110`: Communities & Engagement + 6 units of Industry Experience + Breadth & Depth.

Overlapping requirements receive credit together, while each course's actual units count only once toward the 160-unit total.

Each Semester 2 card can add **Special Term Part 1** and **Part 2** for its academic year. Enabled terms are saved with the plan. You can hide an empty term or move modules between it and regular semesters. Term placement does not verify course availability.

The **Minor · Quantitative Finance** course group uses the [NUS Mathematics minor list](https://www.math.nus.edu.sg/ug/majmin/minors/qfmin/). Courses already listed under the CS mathematics requirements keep their original placement and are marked as QF minor options. This is a course list, not a minor completion checker.
## Export to NUSMods Planner

Choose **Export to NUSMods Planner**, set your Year 1 starting year, and download the JSON file. In [NUSMods Planner](https://nusmods.com/planner), choose **Upload** and select `nusmods-planner.json`. Uploading replaces the existing NUSMods plan. The file preserves semester and Special Term placements, module order and manually entered course titles and units. Unscheduled modules go into “Plan to Take.” Use **Export** for a Degree Compass backup that also preserves completion status and requirements settings.

## Where your data lives

There is no login or server database. Your plan is stored in this browser's `localStorage` only. Use **Export** to save a JSON backup, and **Import** to restore it. Clearing browser storage or using another browser will not carry the plan across automatically.

## Official sources

- [Computer Science AY2022/23 cohort requirements](https://www.comp.nus.edu.sg/cug/per-cohort/cs/cs-22-23/)
- [School of Computing Common Curriculum AY2022/23](https://www.comp.nus.edu.sg/cug/soc-22-23/)
- [General Education pillar course lists](https://www.nus.edu.sg/registrar/academic-information-policies/undergraduate-students/general-education/list-of-courses-approved-under-the-ge-pillars)
- [Computer Science focus areas](https://www.comp.nus.edu.sg/programmes/ug/focus/)

This is an unofficial planning aid. Confirm module availability, prerequisites, exemptions, mappings, and graduation eligibility against the official handbook or with an academic adviser.
