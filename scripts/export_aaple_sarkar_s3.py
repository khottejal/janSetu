import json
import zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

XLSX_PATH = Path(r"C:\Users\HP\Downloads\JanSetu_AapleSarkar_Structured_v2.xlsx")
OUT_DIR = Path(__file__).resolve().parents[1] / "infra" / "seed-data" / "aaple_sarkar"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
DISTRICT_SHEETS = {"Sangli", "Kolhapur", "Mumbai City", "Pune"}


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    partitions: dict[tuple[str, str], dict[tuple[str, str], dict]] = defaultdict(dict)
    summary = {}

    with zipfile.ZipFile(XLSX_PATH, "r") as z:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall("m:si", NS):
                shared.append(
                    "".join(
                        t.text or ""
                        for t in si.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")
                    )
                )

        wb_root = ET.fromstring(z.read("xl/workbook.xml"))
        rels_root = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels_root}

        for sheet in wb_root.findall(".//m:sheet", NS):
            name = sheet.attrib["name"]
            if name not in DISTRICT_SHEETS:
                continue
            rid = sheet.attrib[
                "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
            ]
            target = "xl/" + rel_map[rid].lstrip("/")
            s_root = ET.fromstring(z.read(target))
            rows = s_root.findall(".//m:sheetData/m:row", NS)
            headers: list[str] = []
            for idx, r in enumerate(rows):
                vals = []
                for c in r.findall("m:c", NS):
                    t = c.attrib.get("t", "")
                    v_el = c.find("m:v", NS)
                    val = v_el.text if v_el is not None else ""
                    if t == "s" and val.isdigit():
                        val = shared[int(val)]
                    vals.append(val)
                if idx == 0:
                    headers = vals
                    continue
                if len(vals) < 12:
                    continue
                row = dict(zip(headers, vals))
                dept_code = (row.get("deptCode") or "").strip().upper()
                dist_code = (row.get("districtCode") or "").strip().upper()
                office_code = (row.get("officeCode") or "").strip().upper()
                office_name = (row.get("Office") or "").strip()
                taluka = (row.get("Taluka") or "").strip()
                if not dept_code or not dist_code or not office_code or not office_name:
                    continue

                key = (dist_code, dept_code)
                entry_key = (office_code, taluka)
                if entry_key not in partitions[key]:
                    partitions[key][entry_key] = {
                        "officeCode": office_code,
                        "officeId": f"{dist_code}_{office_code}",
                        "officeName": office_name,
                        "taluka": taluka,
                        "districtCode": dist_code,
                        "districtName": (row.get("districtName") or name).strip(),
                        "stateCode": (row.get("stateCode") or "MH").strip(),
                        "deptCode": dept_code,
                        "department": (row.get("Department") or "").strip(),
                        "hierarchyType": (row.get("hierarchyType") or "BOTH").strip(),
                        "areaType": (row.get("Area Type") or "").strip(),
                        "sampleIssues": [],
                    }
                issue_txt = (row.get("Nature of Issue") or "").strip()
                samples = partitions[key][entry_key]["sampleIssues"]
                if issue_txt and issue_txt not in samples and len(samples) < 5:
                    samples.append(issue_txt)

    for (dist_code, dept_code), entries_map in sorted(partitions.items()):
        entries = list(entries_map.values())
        out_file = OUT_DIR / f"{dist_code}_{dept_code}.json"
        out_file.write_text(json.dumps(entries, indent=2, ensure_ascii=False), encoding="utf-8")
        summary[f"{dist_code}_{dept_code}"] = len(entries)

    print(f"Exported {len(summary)} partitioned JSON files to {OUT_DIR}:")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

