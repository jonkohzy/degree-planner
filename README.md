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

Each academic year has its own row, with one shared block for any Special Terms. Backlog and Exemptions sit below the timeline. Move a course from Backlog into a term to count it toward degree or minor requirements.

Enable the optional **Quantitative Finance minor** tracker on Requirements to see completed and planned credit against the [NUS Mathematics minor requirements](https://www.math.nus.edu.sg/ug/majmin/minors/qfmin/). The tracker highlights CS maths options without adding any CS degree requirements or counting a course twice toward the 160-unit total.

## Import or export a plan

**Import** accepts NUSMods Planner JSON and older Degree Compass backups. **Export** downloads a NUSMods Planner-compatible JSON file, with an editable starting year. Use **Upload** in [NUSMods Planner](https://nusmods.com/planner) to load it there; uploading replaces your saved NUSMods plan. Semester order, Special Terms, exemptions, custom courses and “Plan to Take” are preserved. Exemptions are not treated as earned credits in Degree Compass.

Degree Compass also saves completion marks, dropdown preferences and tracker settings in extra JSON metadata. NUSMods ignores that metadata and does not include it in its own exports. When importing a plain NUSMods file into an existing Degree Compass plan, completion marks for matching courses are retained; new entries start as planned. Keep the original Degree Compass export if you need a full restore.

## Where your data lives

There is no login or server database. Your plan is stored in this browser's `localStorage` only. Use **Export** to save a JSON backup, and **Import** to restore it. Clearing browser storage or using another browser will not carry the plan across automatically.

## Official sources

- [Computer Science AY2022/23 cohort requirements](https://www.comp.nus.edu.sg/cug/per-cohort/cs/cs-22-23/)
- [School of Computing Common Curriculum AY2022/23](https://www.comp.nus.edu.sg/cug/soc-22-23/)
- [General Education pillar course lists](https://www.nus.edu.sg/registrar/academic-information-policies/undergraduate-students/general-education/list-of-courses-approved-under-the-ge-pillars)
- [Computer Science focus areas](https://www.comp.nus.edu.sg/programmes/ug/focus/)

This is an unofficial planning aid. Confirm module availability, prerequisites, exemptions, mappings, and graduation eligibility against the official handbook or with an academic adviser.
