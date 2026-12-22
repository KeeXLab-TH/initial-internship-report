use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use wasm_bindgen::prelude::*;

#[derive(Deserialize)]
pub struct WorkLogInput {
    pub id: String,
    pub date: String,
    #[serde(rename = "startTime")]
    pub start_time: String,
    #[serde(rename = "endTime")]
    pub end_time: String,
    #[serde(rename = "breakMinutes", default)]
    pub break_minutes: u32,
    pub title: String,
    pub details: String,
    #[serde(default)]
    pub learnings: String,
    pub category: String,
    pub status: String,
}

#[derive(Serialize)]
pub struct CategoryStat {
    pub category: String,
    pub count: usize,
    pub hours: f64,
}

#[derive(Clone, Serialize)]
pub struct DailyPoint {
    pub date: String,
    pub hours: f64,
}

#[derive(Serialize)]
pub struct InternshipStats {
    #[serde(rename = "totalHours")]
    pub total_hours: f64,
    #[serde(rename = "totalMinutes")]
    pub total_minutes: i64,
    #[serde(rename = "totalLogs")]
    pub total_logs: usize,
    #[serde(rename = "approvedLogs")]
    pub approved_logs: usize,
    #[serde(rename = "pendingLogs")]
    pub pending_logs: usize,
    #[serde(rename = "avgHoursPerDay")]
    pub avg_hours_per_day: f64,
    #[serde(rename = "daysElapsed")]
    pub days_elapsed: i64,
    #[serde(rename = "totalDays")]
    pub total_days: i64,
    #[serde(rename = "daysRemaining")]
    pub days_remaining: i64,
    #[serde(rename = "hoursProgressPercent")]
    pub hours_progress_percent: f64,
    #[serde(rename = "daysProgressPercent")]
    pub days_progress_percent: f64,
    #[serde(rename = "categoryBreakdown")]
    pub category_breakdown: Vec<CategoryStat>,
    #[serde(rename = "recentDailyHours")]
    pub recent_daily_hours: Vec<DailyPoint>,
}

#[derive(Deserialize)]
pub struct ReportMeta {
    #[serde(rename = "companyName")]
    pub company_name: String,
    #[serde(rename = "roundLabel")]
    pub round_label: String,
    #[serde(rename = "startDate")]
    pub start_date: String,
    #[serde(rename = "endDate")]
    pub end_date: String,
    #[serde(rename = "internName")]
    pub intern_name: String,
    #[serde(rename = "studentId")]
    pub student_id: String,
    pub department: String,
    pub supervisor: String,
}

fn parse_time_to_minutes(t: &str) -> Option<i32> {
    let parts: Vec<&str> = t.trim().split(':').collect();
    if parts.len() != 2 {
        return None;
    }
    let h: i32 = parts[0].parse().ok()?;
    let m: i32 = parts[1].parse().ok()?;
    if !(0..=23).contains(&h) || !(0..=59).contains(&m) {
        return None;
    }
    Some(h * 60 + m)
}

/// Howard Hinnant's civil-from-days / days-from-civil algorithm (no external chrono needed in WASM)
fn parse_date_to_epoch_days(d: &str) -> Option<i64> {
    let parts: Vec<&str> = d.trim().split('-').collect();
    if parts.len() != 3 {
        return None;
    }
    let y: i64 = parts[0].parse().ok()?;
    let m: i64 = parts[1].parse().ok()?;
    let day: i64 = parts[2].parse().ok()?;
    if !(1..=12).contains(&m) || !(1..=31).contains(&day) {
        return None;
    }
    let y_adj = y - if m <= 2 { 1 } else { 0 };
    let era = if y_adj >= 0 { y_adj } else { y_adj - 399 } / 400;
    let yoe = y_adj - era * 400;
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + day - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    Some(era * 146097 + doe - 719468)
}

fn round_two(val: f64) -> f64 {
    (val * 100.0).round() / 100.0
}

#[wasm_bindgen]
pub fn wasm_engine_info() -> String {
    "Initial Internship Report • Rust/WASM Engine v1.0.0".to_string()
}

#[wasm_bindgen]
pub fn compute_duration_minutes(start_time: &str, end_time: &str, break_minutes: u32) -> i32 {
    let s = match parse_time_to_minutes(start_time) {
        Some(v) => v,
        None => return 0,
    };
    let e = match parse_time_to_minutes(end_time) {
        Some(v) => v,
        None => return 0,
    };
    let raw = if e >= s { e - s } else { (24 * 60 - s) + e };
    let net = raw - (break_minutes as i32);
    if net > 0 { net } else { 0 }
}

#[wasm_bindgen]
pub fn compute_internship_stats(
    logs_json: &str,
    start_date: &str,
    end_date: &str,
    current_date: &str,
    target_hours: f64,
) -> String {
    let logs: Vec<WorkLogInput> = serde_json::from_str(logs_json).unwrap_or_default();

    let mut total_minutes: i64 = 0;
    let mut approved_logs: usize = 0;
    let mut pending_logs: usize = 0;
    let mut cat_map: BTreeMap<String, (usize, i64)> = BTreeMap::new();
    let mut date_map: BTreeMap<String, i64> = BTreeMap::new();

    for log in &logs {
        let mins = compute_duration_minutes(&log.start_time, &log.end_time, log.break_minutes) as i64;
        total_minutes += mins;

        if log.status == "approved" {
            approved_logs += 1;
        } else {
            pending_logs += 1;
        }

        let cat_entry = cat_map.entry(log.category.clone()).or_insert((0, 0));
        cat_entry.0 += 1;
        cat_entry.1 += mins;

        let day_entry = date_map.entry(log.date.clone()).or_insert(0);
        *day_entry += mins;
    }

    let total_hours = round_two(total_minutes as f64 / 60.0);
    let total_logs = logs.len();
    let unique_days = date_map.len();
    let avg_hours_per_day = if unique_days > 0 {
        round_two(total_hours / unique_days as f64)
    } else {
        0.0
    };

    let start_d = parse_date_to_epoch_days(start_date).unwrap_or(0);
    let end_d = parse_date_to_epoch_days(end_date).unwrap_or(start_d);
    let curr_d = parse_date_to_epoch_days(current_date).unwrap_or(start_d);

    let total_days = if end_d >= start_d { (end_d - start_d) + 1 } else { 0 };
    let days_elapsed = if curr_d < start_d {
        0
    } else if curr_d > end_d {
        total_days
    } else {
        (curr_d - start_d) + 1
    };
    let days_remaining = if total_days > days_elapsed {
        total_days - days_elapsed
    } else {
        0
    };

    let hours_progress_percent = if target_hours > 0.0 {
        round_two(((total_hours / target_hours) * 100.0).min(100.0))
    } else {
        0.0
    };

    let days_progress_percent = if total_days > 0 {
        round_two(((days_elapsed as f64 / total_days as f64) * 100.0).min(100.0))
    } else {
        0.0
    };

    let mut category_breakdown: Vec<CategoryStat> = cat_map
        .into_iter()
        .map(|(category, (count, mins))| CategoryStat {
            category,
            count,
            hours: round_two(mins as f64 / 60.0),
        })
        .collect();
    category_breakdown.sort_by(|a, b| b.hours.partial_cmp(&a.hours).unwrap_or(std::cmp::Ordering::Equal));

    let all_days: Vec<DailyPoint> = date_map
        .into_iter()
        .map(|(date, mins)| DailyPoint {
            date,
            hours: round_two(mins as f64 / 60.0),
        })
        .collect();
    let start_idx = if all_days.len() > 7 { all_days.len() - 7 } else { 0 };
    let recent_daily_hours = all_days[start_idx..].to_vec();

    let stats = InternshipStats {
        total_hours,
        total_minutes,
        total_logs,
        approved_logs,
        pending_logs,
        avg_hours_per_day,
        days_elapsed,
        total_days,
        days_remaining,
        hours_progress_percent,
        days_progress_percent,
        category_breakdown,
        recent_daily_hours,
    };

    serde_json::to_string(&stats).unwrap_or_else(|_| "{}".to_string())
}

fn csv_escape(s: &str) -> String {
    let escaped = s.replace('"', "\"\"");
    format!("\"{}\"", escaped)
}

#[wasm_bindgen]
pub fn export_logs_csv(
    logs_json: &str,
    company_name: &str,
    intern_name: &str,
    round_label: &str,
) -> String {
    let mut logs: Vec<WorkLogInput> = serde_json::from_str(logs_json).unwrap_or_default();
    logs.sort_by(|a, b| a.date.cmp(&b.date).then(a.start_time.cmp(&b.start_time)));

    let mut out = String::from("\u{FEFF}");
    out.push_str(&format!(
        "Company,{}\nIntern,{}\nTerm/Round,{}\n\n",
        csv_escape(company_name),
        csv_escape(intern_name),
        csv_escape(round_label)
    ));
    out.push_str("Date,Start Time,End Time,Break (min),Hours,Category,Title,Details,Learnings,Status\n");

    for log in &logs {
        let mins = compute_duration_minutes(&log.start_time, &log.end_time, log.break_minutes);
        let hrs = round_two(mins as f64 / 60.0);
        out.push_str(&format!(
            "{},{},{},{},{:.2},{},{},{},{},{}\n",
            csv_escape(&log.date),
            csv_escape(&log.start_time),
            csv_escape(&log.end_time),
            log.break_minutes,
            hrs,
            csv_escape(&log.category),
            csv_escape(&log.title),
            csv_escape(&log.details),
            csv_escape(&log.learnings),
            csv_escape(&log.status),
        ));
    }

    out
}

#[wasm_bindgen]
pub fn export_report_markdown(logs_json: &str, meta_json: &str) -> String {
    let mut logs: Vec<WorkLogInput> = serde_json::from_str(logs_json).unwrap_or_default();
    let meta: ReportMeta = serde_json::from_str(meta_json).unwrap_or(ReportMeta {
        company_name: "-".into(),
        round_label: "-".into(),
        start_date: "-".into(),
        end_date: "-".into(),
        intern_name: "-".into(),
        student_id: "-".into(),
        department: "-".into(),
        supervisor: "-".into(),
    });
    logs.sort_by(|a, b| a.date.cmp(&b.date).then(a.start_time.cmp(&b.start_time)));

    let mut total_mins = 0;
    for l in &logs {
        total_mins += compute_duration_minutes(&l.start_time, &l.end_time, l.break_minutes);
    }

    let mut md = format!(
        "# Initial Internship Report\n\n\
         - **บริษัท / หน่วยงาน:** {}\n\
         - **รอบ / เทอม:** {} ({} ถึง {})\n\
         - **นักศึกษาฝึกงาน:** {} ({})\n\
         - **แผนก:** {}\n\
         - **ผู้ควบคุมการฝึกงาน:** {}\n\
         - **ชั่วโมงรวมทั้งหมด:** {:.2} ชั่วโมง ({} รายการ)\n\n\
         ---\n\n\
         ## บันทึกการทำงาน\n\n",
        meta.company_name,
        meta.round_label,
        meta.start_date,
        meta.end_date,
        meta.intern_name,
        meta.student_id,
        meta.department,
        meta.supervisor,
        total_mins as f64 / 60.0,
        logs.len()
    );

    for (idx, l) in logs.iter().enumerate() {
        let hrs = compute_duration_minutes(&l.start_time, &l.end_time, l.break_minutes) as f64 / 60.0;
        md.push_str(&format!(
            "### {}. {} ({} - {}, {:.2} ชม.) — [{}]\n\
             **หัวข้อ:** {}\n\n\
             **รายละเอียด:** {}\n\n",
            idx + 1,
            l.date,
            l.start_time,
            l.end_time,
            hrs,
            l.category,
            l.title,
            l.details
        ));
        if !l.learnings.trim().is_empty() {
            md.push_str(&format!("**สิ่งที่ได้เรียนรู้:** {}\n\n", l.learnings));
        }
    }

    md
}
