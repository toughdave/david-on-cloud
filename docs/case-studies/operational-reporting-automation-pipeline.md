# Checking a recurring report

## Project Summary
I delivered 250+ reports per academic or programme cycle. I used Python and SQL to prepare the data and checked discrepancies before handover.

## Work Context
Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I prepared data checks and summaries for Centre leadership. The report count covers my work across the Centre.

## Checking the data
I followed up on missing or inconsistent entries with the staff who supplied them.

## Example check
The sample Python script keeps the first row per key. I check the output for blank fields and invalid dates even after a successful run.

## A closer look
Use a fresh copy of the scripting repository and its sample data. From the repository root, run python scripts/python/etl/etl_runner.py --config data/sample/etl_config.json --apply

Compare data/sample/student_records_source.csv with output/student_records_etl.csv and reports/etl_summary.json. Check conflicting student_id values before inspecting blank fields and dates. In my run, seven incomplete rows remained among 139 output rows.

## Related material
https://github.com/toughdave/scripting/blob/main/scripts/python/etl/etl_runner.py
