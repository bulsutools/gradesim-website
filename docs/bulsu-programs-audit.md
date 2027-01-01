# BulSU Program Catalog — Audit

Data source: `src/lib/data/programs-bulsu.json`. Every entry except `BSCpE` is
`available: false` with empty `majorCourses`/`requiredCodes` — curricula not yet
extracted. Names are display names, abbreviated from the official degree names
(degree type kept where it is not a BS, e.g. `BPA`, `LL.B`, `JD`, `BPE`).

**Entry count: 142** (1 available: BSCpE; 79 main campus; 63 across 5 external
campuses: Bustos 20, Meneses 13, Sarmiento 16, Hagonoy 10, San Rafael 4).

## Code scheme

Codes are **internal keys** for the app, not ALAB SMS ids. ALAB SMS identifies
programs numerically (`program.id`), with `program.code` all-caps
(`BSCPE`) and `curriculum.code` like `BSCpE (Revised 2024)`. Our keys use the
mixed-case BulSU/CHED convention students recognize (`BSCpE`, `BSCE`, `BLIS`).

- **Main campus** programs have no prefix: `BSCpE`, `BSIT`, `BSA`.
- **External campuses** use the real ALAB SMS campus codes from
  `/enrollment/me` `settings.campus_windows`: `BC-` (Bustos), `MC-` (Meneses),
  `SC-` (Sarmiento), `HC-` (Hagonoy), `SRC-` (San Rafael). Main campus has no
  prefix.
- **ALAB mapping (2027-01-02):** 76 of 79 main-campus entries now carry `alabCode` + `alabProgramId` taken from the real `academic/programs?campus_id=1` HAR capture (`/home/kaoru/alabsms`). Unmapped main entries: `BSBA-ECO`, `BSBA-FM` (ALAB only exposes general `BSBA`/`BSBA (CBA)`/`BSBA-MM`), and `BIT-ELEC` (no electrical code in ALAB's CIT list). External-campus entries remain unmapped until a campus_id=2..6 capture exists. `BSCpE` also carries `curriculumCode: "BSCpE (Revised 2024)"` from the real student curriculum.
- **Program codes are provisional** until verified per-program against ALAB SMS.
  Entries marked provisional in the remap spec: `BSMEE`, `BS-ENT`, `BALM`,
  `BS-CRIM`, `BSIS`, `BSBio`, `BSEnvSci`, `BSMath-*`, `BSES-FC`, `BSES-FM`,
  `CertPE`, `BSPW`, `EdD`, `DPADM`, `MPE`, `MAEd`, `MOE`, `MSCIVIL`, `MSCS`,
  `MSECE`, `SC-BSDSA`, `SRC-BSMT`.
- External entries for the same degree as main reuse the main program slug
  after the campus prefix (`BC-BSCpE` = Bustos BS Computer Engineering, same
  program as main `BSCpE` on a different campus; `BC-BSIE` likewise).

## Main Campus

| code | college | name | available |
| --- | --- | --- | --- |
| BFA-VC | CAFA — College of Architecture and Fine Arts | BFA Visual Communication | false |
| BLA | CAFA | BLA Landscape Architecture | false |
| BSArch | CAFA | BS Architecture | false |
| BAB | CAL — College of Arts and Letters | BA Broadcasting | false |
| BAJ | CAL | BA Journalism | false |
| BFAPAT | CAL | BFA Performing Arts (Theater Track) | false |
| BSPW | CAL | Batsilyer ng Sining sa Malikhaing Pagsulat | false |
| BSA | CBEA — College of Business Education and Accountancy | BS Accountancy | false |
| BSBA-ECO | CBEA | BSBA Business Economics | false |
| BSBA-FM | CBEA | BSBA Financial Management | false |
| BSBA-MKT | CBEA | BSBA Marketing Management | false |
| BS-ENT | CBEA | BS Entrepreneurship | false |
| BALM | CCJE — College of Criminal Justice Education | BA Legal Management | false |
| BS-CRIM | CCJE | BS Criminology | false |
| BSHM | CHTM — College of Hospitality and Tourism Management | BS Hospitality Management | false |
| BSTM | CHTM | BS Tourism Management | false |
| BLIS | CICT — College of Information and Communications Technology | BS Library and Information Science | false |
| BSIS | CICT | BS Information System | false |
| BSIT | CICT | BS Information Technology | false |
| BIT-AUTO | CIT — College of Industrial Technology | BIT Automotive | false |
| BIT-COM | CIT | BIT Computer | false |
| BIT-DRAFT | CIT | BIT Drafting | false |
| BIT-ELEC | CIT | BIT Electrical | false |
| BIT-ECT | CIT | BIT Electronics & Communication Technology | false |
| BIT-ET | CIT | BIT Electronics Technology | false |
| BIT-FP | CIT | BIT Food Processing Technology | false |
| BIT-HVACR | CIT | BIT HVACR | false |
| BIT-MECH | CIT | BIT Mechanical | false |
| BIT-MECHT | CIT | BIT Mechatronics Technology | false |
| BIT-WELD | CIT | BIT Welding Technology | false |
| LL.B | CLAW — College of Law | Bachelor of Laws | false |
| JD | CLAW | Juris Doctor | false |
| BSN | CN — College of Nursing | BS Nursing | false |
| BSCpE | COE — College of Engineering | BS Computer Engineering | true |
| BSCE | COE | BS Civil Engineering | false |
| BSEE | COE | BS Electrical Engineering | false |
| BSECE | COE | BS Electronics Engineering | false |
| BSIE | COE | BS Industrial Engineering | false |
| BSMfE | COE | BS Manufacturing Engineering | false |
| BSME | COE | BS Mechanical Engineering | false |
| BSMEE | COE | BS Mechatronics Engineering | false |
| BECE | CPTED — College of Professional Teacher Education | Bachelor of Early Childhood Education | false |
| BEED | CPTED | Bachelor of Elementary Education | false |
| BPE | CPTED | Bachelor of Physical Education | false |
| BSED-ENG-MAND | CPTED | BSEd English minor Mandarin | false |
| BSED-FIL | CPTED | BSEd Filipino | false |
| BSED-MATH | CPTED | BSEd Math | false |
| BSED-SCI | CPTED | BSEd Sciences | false |
| BSED-SOCST | CPTED | BSEd Social Studies | false |
| BSED-VE | CPTED | BSEd Values Education | false |
| BTE-HOMEEC | CPTED | BTE Major Home Economics | false |
| BTE-IA | CPTED | BTE Major Industrial Arts | false |
| BTE-ICT | CPTED | BTE Major ICT | false |
| BSBio | CS — College of Science | BS Biology | false |
| BSEnvSci | CS | BS Environmental Science | false |
| BSFT | CS | BS Food Technology | false |
| BSMath-STAT | CS | BS Math Applied Statistics | false |
| BSMath-BIZAPP | CS | BS Math Business Applications | false |
| BSMath-CS | CS | BS Math Computer Science | false |
| BSES-FC | CSER — College of Sports, Exercise and Recreation | BS Exercise and Sports Sciences Fitness and Sports Coaching | false |
| BSES-FM | CSER | BS Exercise and Sports Sciences Fitness and Sports Management | false |
| CertPE | CSER | Certificate of Physical Education | false |
| BPA | CSSP — College of Social Sciences and Philosophy | Bachelor of Public Administration | false |
| BSPSY | CSSP | BS Psychology | false |
| BSSW | CSSP | BS Social Work | false |
| EdD | GS — Graduate School | Doctor of Education | false |
| PhD | GS | Doctor of Philosophy | false |
| DPADM | GS | Doctor of Public Administration | false |
| MBA | GS | MBA | false |
| MPE | GS | Master in Physical Education | false |
| MPA | GS | Master in Public Administration | false |
| MAEd | GS | MA in Education | false |
| MOE | GS | Master of Engineering Program | false |
| MITM | GS | Master of Industrial Technology Management | false |
| MIT | GS | Master of Information Technology | false |
| MME | GS | Master of Manufacturing Engineering | false |
| MSCIVIL | GS | MS Civil Engineering | false |
| MSCS | GS | MS Computer Engineering | false |
| MSECE | GS | MS Electronics and Communications Engineering | false |

## External Campuses

Campus prefix = real ALAB SMS campus code. `college`/`campus` fields unchanged.

| code | campus | college | name | available |
| --- | --- | --- | --- | --- |
| BC-BEED | Bustos | BUSTOS — Bustos Campus | Bachelor of Elementary Education | false |
| BC-BECE | Bustos | BUSTOS | Bachelor of Early Childhood Education | false |
| BC-BSED-SCI | Bustos | BUSTOS | BSEd Science | false |
| BC-BSED-ENG-MAND | Bustos | BUSTOS | BSEd English minor Mandarin | false |
| BC-BSED-MATH | Bustos | BUSTOS | BSEd Math | false |
| BC-BSED-SOCST | Bustos | BUSTOS | BSEd Social Studies | false |
| BC-BPE | Bustos | BUSTOS | Bachelor of Physical Education | false |
| BC-BTE-HOMEEC | Bustos | BUSTOS | BTE Major Home Economics | false |
| BC-BSBA-FM | Bustos | BUSTOS | BSBA Financial Management | false |
| BC-BSBA-MKT | Bustos | BUSTOS | BSBA Marketing Management | false |
| BC-BS-ENT | Bustos | BUSTOS | BS Entrepreneurship | false |
| BC-BSIT | Bustos | BUSTOS | BS Information Technology | false |
| BC-BSCpE | Bustos | BUSTOS | BS Computer Engineering | false |
| BC-BSIE | Bustos | BUSTOS | BS Industrial Engineering | false |
| BC-BIT-AUTO | Bustos | BUSTOS | BIT Automotive Technology | false |
| BC-BIT-DRAFT-DG | Bustos | BUSTOS | BIT Drafting and Digital Graphics Technology | false |
| BC-BIT-COM | Bustos | BUSTOS | BIT Computer Technology | false |
| BC-BIT-ET | Bustos | BUSTOS | BIT Electronics Technology | false |
| BC-BIT-ELEC | Bustos | BUSTOS | BIT Electrical Technology | false |
| BC-BIT-FP | Bustos | BUSTOS | BIT Food Processing Technology | false |
| MC-BEED | Meneses | MEN — Meneses Campus | Bachelor of Elementary Education | false |
| MC-BSED-ENG | Meneses | MEN | BSEd English | false |
| MC-BSED-FIL | Meneses | MEN | BSEd Filipino | false |
| MC-BSED-MATH | Meneses | MEN | BSEd Math | false |
| MC-BSED-SCI | Meneses | MEN | BSEd Science | false |
| MC-BPE | Meneses | MEN | BPE (School Physical Education) | false |
| MC-BSHM | Meneses | MEN | BS Hospitality Management | false |
| MC-BSCpE | Meneses | MEN | BS Computer Engineering | false |
| MC-BSBA | Meneses | MEN | BS Business Administration | false |
| MC-BSIT | Meneses | MEN | BS Information Technology | false |
| MC-BIT-FP | Meneses | MEN | BIT Food Processing Technology | false |
| MC-BIT-COMTECH | Meneses | MEN | BIT Computer Technology | false |
| MC-BIT-ET | Meneses | MEN | BIT Electronics Technology | false |
| SC-BEED | Sarmiento | SAR — Sarmiento Campus | BS Elementary Education | false |
| SC-BSED-ENG | Sarmiento | SAR | BSEd English | false |
| SC-BSED-FIL | Sarmiento | SAR | BSEd Filipino | false |
| SC-BSED-MATH | Sarmiento | SAR | BSEd Math | false |
| SC-BSED-SCI | Sarmiento | SAR | BSEd Science | false |
| SC-BSED-SOCST | Sarmiento | SAR | BSEd Social Studies | false |
| SC-BIT-COM | Sarmiento | SAR | BIT Computer Technology | false |
| SC-BIT-DRAFT | Sarmiento | SAR | BIT Drafting Technology | false |
| SC-BIT-ET | Sarmiento | SAR | BIT Electronics Technology | false |
| SC-BIT-FP | Sarmiento | SAR | BIT Food Processing Technology | false |
| SC-BSBA | Sarmiento | SAR | BS Business Administration | false |
| SC-BS-ENT | Sarmiento | SAR | BS Entrepreneurship | false |
| SC-BSHM | Sarmiento | SAR | BS Hospitality Management | false |
| SC-BSTM | Sarmiento | SAR | BS Tourism Management | false |
| SC-BSIT | Sarmiento | SAR | BS Information Technology | false |
| SC-BSDSA | Sarmiento | SAR | BS Data Science and Analytics (Geospatial and Big Data) | false |
| HC-BSED-ENG-MAND | Hagonoy | HAG — Hagonoy Campus | BSEd English minor Mandarin | false |
| HC-BSED-MATH | Hagonoy | HAG | BSEd Math | false |
| HC-BEED | Hagonoy | HAG | Bachelor of Elementary Education | false |
| HC-BTE-HOMEEC | Hagonoy | HAG | BTE Major Home Economics | false |
| HC-BTE-IA | Hagonoy | HAG | BTE Major Industrial Arts | false |
| HC-BSHM | Hagonoy | HAG | BS Hospitality Management | false |
| HC-BSTM | Hagonoy | HAG | BS Tourism Management | false |
| HC-BSIT | Hagonoy | HAG | BS Information Technology | false |
| HC-BIT-COMTECH | Hagonoy | HAG | BIT Computer Technology | false |
| HC-BIT-FP | Hagonoy | HAG | BIT Food Processing Technology | false |
| SRC-BSPSY | San Rafael | SRC — San Rafael Campus | BS Psychology | false |
| SRC-BSMT | San Rafael | SRC | BS Medical Technology | false |
| SRC-BSN | San Rafael | SRC | BS Nursing | false |
| SRC-BSBio | San Rafael | SRC | BS Biology | false |

## Decisions / ambiguities

- **Code scheme**: see "Code scheme" above. Campus prefixes are real ALAB SMS
  campus codes (`BC`, `MC`, `SC`, `HC`, `SRC`); the old `BUSTOS-`, `MEN-`,
  `SAR-`, `HAG-`, `SRR-` prefixes were renamed. The San Rafael `college` key is
  `SRC` to match its prefixes; the other campus `college` keys are `BUSTOS`,
  `MEN`, `SAR`, `HAG` and their `collegeName` values are the campus names.
- **Catalog completeness**: cross-checked against the two source lists
  (`bulacan_state_university_academic_programs.md` and
  `bulacan_state_university_external_campuses_programs.md`) on 2026-12-25.
  Added the two missing entries `BC-BTE-HOMEEC` (Bustos BTE Home Economics)
  and `SC-BEED` (Sarmiento BS Elementary Education). Counts are now 79 main +
  63 external = 142 entries (Bustos 20, Meneses 13, Sarmiento 16, Hagonoy 10,
  San Rafael 4).
- **External "BS Computer Engineering"/"BS Industrial Engineering"**: mapped to
  `BC-BSCpE`/`MC-BSCpE`/`BC-BSIE` — same degree as main `BSCpE`/`BSIE`, different
  campus. Name fields keep the program name only; the `campus` field
  distinguishes.
- **BIT codes**: BulSU-internal slugs, kept as `BIT-*`; only the campus prefix
  changed. Name fields expanded to full "BIT … Technology" forms on external
  campuses.
- **College names**: taken from the source list — CBEA = "College of Business
  Education and Accountancy", CCJE = "College of Criminal Justice Education",
  CHTM = "College of Hospitality and Tourism Management", CICT = "College of
  Information and Communications Technology".
- **BSED variants**: "BSEd English" → `BSED-ENG`; "...minor Mandarin" →
  `BSED-ENG-MAND`; "BSEd Sciences" → `BSED-SCI`, "BSEd Science" (external) →
  `BSED-SCI` on that campus (same slug — plural vs singular may be the same
  program).
- **BS Math variants**: "BS Math Applied Statistics" → `BSMath-STAT`;
  "BS Math Business Applications" → `BSMath-BIZAPP`; "BS Math Computer Science"
  → `BSMath-CS`.
- **BSBA variants**: main campus has three specializations (`BSBA-ECO`,
  `BSBA-FM`, `BSBA-MKT`); external campuses list a bare "BSBA"/"BS Business
  Administration" (`MC-BSBA`, `SC-BSBA`) and Bustos lists `-FM`/`-MKT`
  specializations.
- **BTE variants**: "BTE Major X" → `BTE-HOMEEC`, `BTE-IA`, `BTE-ICT`; external
  "BTE Home Economics"/"BTE Industrial Arts" map to the same suffix codes
  (`BC-BTE-HOMEEC` on Bustos; `HC-BTE-HOMEEC` and `HC-BTE-IA` on Hagonoy).
- **BSCpE naming**: main "BS Computer Engineering" keyed `BSCpE` (official
  BulSU program code, mixed case). External campuses use `BC-BSCpE`/`MC-BSCpE`.
- **Law**: "Bachelor of Laws" → `LL.B`; "Juris Doctor" → `JD`.
- **Graduate School**: doctorates `EdD`, `PhD`, `DPADM`; master's `MBA`,
  `MPE`, `MPA`, `MAEd`, `MOE`, `MITM`, `MIT`, `MME`; MS specializations
  `MSCIVIL`, `MSCS`, `MSECE`.
- **Non-degree**: "Certificate of Physical Education" → `CertPE`.
- **BS-DSA**: Sarmiento "BS Data Science and Analytics (Geospatial and Big
  Data)" → `SC-BSDSA` (provisional).
- **BSMT**: San Rafael "BS Medical Technology" → `SRC-BSMT` (provisional).
- **Verbatim names kept**: "Batsilyer ng Sining sa Malikhaing Pagsulat" (`BSPW`,
  provisional), "BIT HVACR", "BPE (School Physical Education)" (Meneses),
  "BS Exercise and Sports Sciences Fitness and Sports Coaching/Management"
  (`BSES-FC`/`BSES-FM`, provisional).

## Follow-up needed before enabling `available`

1. ~~External-campus "BS Computer Engineering" slug collision~~ — resolved:
   recoded to `BC-BSCpE`, `MC-BSCpE`, `BC-BSIE`.
2. "BSBA" bare on Meneses/Sarmiento vs specialized BSBA on main — confirm
   whether external BSBA is a distinct general program.
3. BIT "Electronics" vs "Electronics Technology" distinction on external
   campuses (Bustos lists both `BIT Electronics` and `BIT Electrical`; Meneses
   lists "BIT Electronics Technology"; Sarmiento/Hagonoy list "BIT
   Electronics"/"BIT Computer Technology" variants).
4. Provisional codes marked above need verification against ALAB SMS
   `program.code`/`curriculum.code` per program before students rely on them.
5. UPLB key collision (informational only — `PROGRAMS` map contains only
   BulSU entries, so no runtime collision): `BSBio` normalizes to UPLB's
   `BSBIO` if compared case/punctuation-insensitively. No exact-match
   duplicates between the two catalogs.
