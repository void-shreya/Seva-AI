-- ============================================================================
-- SEVA AI - Initial Verified Government Schemes & Deterministic Criteria Seed
-- ============================================================================
-- Run this after database/schema.sql in the Supabase SQL Editor.
-- Note: Schemes here reflect publicly documented official portal guidelines.
-- Users are always directed to official government portals for final rules.
-- ============================================================================

INSERT INTO public.schemes (
  slug, name, name_hi, ministry_or_department, level, state_applicability,
  category, description, target_beneficiaries, benefits_summary,
  application_process, required_documents, official_url, source_portal, is_verified_source
) VALUES
(
  'nsp-central-sector-scholarship',
  'Central Sector Scheme of Scholarship for College and University Students (CSSS)',
  'कॉलेज और विश्वविद्यालय के छात्रों के लिए केंद्रीय क्षेत्र छात्रवृत्ति योजना',
  'Department of Higher Education, Ministry of Education',
  'central',
  'All India',
  'Education & Scholarships',
  'Merit-cum-means scholarship for meritorious students who are above the 80th percentile in Class 12 board examinations and pursuing regular degree courses.',
  'Regular college and university students (UG/PG) from families with gross annual income up to ₹4.50 lakh.',
  '₹12,000 per annum at graduation level (first 3 years) and ₹20,000 per annum at postgraduate level (and 4th/5th year of professional courses).',
  'Apply online via the National Scholarship Portal (NSP) before the annual deadline, followed by institute and state verification.',
  '["identity_proof", "income_certificate", "academic_marksheet", "bonafide_certificate", "bank_passbook"]'::jsonb,
  'https://scholarships.gov.in/',
  'National Scholarship Portal (NSP)',
  TRUE
),
(
  'mp-post-matric-scholarship-sc',
  'Post Matric Scholarship Scheme for SC Students – Madhya Pradesh',
  'अनुसूचित जाति पोस्ट मैट्रिक छात्रवृत्ति योजना – मध्य प्रदेश',
  'Scheduled Caste Welfare Department, Government of Madhya Pradesh',
  'state',
  'Madhya Pradesh',
  'Education & Scholarships',
  'State-administered post-matric financial assistance covering tuition fees and maintenance allowance for Scheduled Caste students domiciled in Madhya Pradesh.',
  'SC category students domiciled in Madhya Pradesh pursuing post-matriculation (Class 11 onwards / college) studies.',
  'Tuition fee reimbursement and monthly maintenance allowance as per course group and hosteller/day-scholar status (100% fee coverage for annual family income up to ₹6.00 lakh).',
  'Register and submit application on MP Scholarship Portal 2.0 / MPTAAS with Aadhaar e-KYC and institution verification.',
  '["identity_proof", "domicile_certificate", "caste_certificate", "income_certificate", "academic_marksheet", "bonafide_certificate", "bank_passbook"]'::jsonb,
  'https://hescholarship.mp.gov.in/',
  'MP Scholarship Portal 2.0',
  TRUE
),
(
  'mp-post-matric-scholarship-obc',
  'Post Matric Scholarship Scheme for OBC Students – Madhya Pradesh',
  'अन्य पिछड़ा वर्ग पोस्ट मैट्रिक छात्रवृत्ति योजना – मध्य प्रदेश',
  'Backward Classes and Minority Welfare Department, Government of Madhya Pradesh',
  'state',
  'Madhya Pradesh',
  'Education & Scholarships',
  'Financial assistance for Other Backward Classes (OBC) students domiciled in Madhya Pradesh enrolled in post-matric and higher education institutions.',
  'OBC students domiciled in Madhya Pradesh with annual family income up to ₹3.00 lakh.',
  'Reimbursement of prescribed non-refundable fees and maintenance allowance based on course category.',
  'Apply online on MP Scholarship Portal 2.0 with Samagra ID, income certificate, caste certificate, and college fee receipt.',
  '["identity_proof", "domicile_certificate", "caste_certificate", "income_certificate", "academic_marksheet", "bonafide_certificate", "bank_passbook"]'::jsonb,
  'https://hescholarship.mp.gov.in/',
  'MP Scholarship Portal 2.0',
  TRUE
),
(
  'mp-post-matric-scholarship-st-mptaas',
  'Post Matric Scholarship Scheme for ST Students (MPTAAS) – Madhya Pradesh',
  'अनुसूचित जनजाति पोस्ट मैट्रिक छात्रवृत्ति योजना (MPTAAS) – मध्य प्रदेश',
  'Tribal Affairs Department, Government of Madhya Pradesh',
  'state',
  'Madhya Pradesh',
  'Education & Scholarships',
  'Scholarship assistance for Scheduled Tribe students of Madhya Pradesh studying in Class 11, 12, diploma, undergraduate, and postgraduate programs.',
  'ST category students domiciled in Madhya Pradesh with annual family income up to ₹2.50 lakh.',
  'Full compulsory fee reimbursement and maintenance allowance credited directly via DBT.',
  'Create MPTAAS profile on the MP Tribal Affairs portal, complete e-KYC, and submit online with institute verification.',
  '["identity_proof", "domicile_certificate", "caste_certificate", "income_certificate", "academic_marksheet", "bonafide_certificate", "bank_passbook"]'::jsonb,
  'https://www.tribal.mp.gov.in/MPTAAS',
  'MPTAAS Portal (MP Tribal Affairs)',
  TRUE
),
(
  'pm-kisan-samman-nidhi',
  'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
  'प्रधानमंत्री किसान सम्मान निधि (पीएम-किसान)',
  'Ministry of Agriculture and Farmers Welfare',
  'central',
  'All India',
  'Agriculture & Farmers',
  'Central sector income-support scheme providing direct financial assistance to landholding farmer families across India (subject to exclusion criteria).',
  'Small, marginal, and all landholding farmer families owning cultivable land as per state/UT land records.',
  '₹6,000 per year transferred directly to bank accounts in three equal 4-monthly installments of ₹2,000.',
  'Register online through PM-KISAN portal, CSC centre, or state nodal officer with Aadhaar e-KYC and land records.',
  '["identity_proof", "land_record", "bank_passbook"]'::jsonb,
  'https://pmkisan.gov.in/',
  'PM-KISAN Official Portal',
  TRUE
),
(
  'pmay-urban',
  'Pradhan Mantri Awas Yojana – Urban (PMAY-U)',
  'प्रधानमंत्री आवास योजना – शहरी',
  'Ministry of Housing and Urban Affairs',
  'central',
  'All India',
  'Housing & Shelter',
  'Housing-for-All mission assisting urban EWS, LIG, and MIG families who do not own a pucca house anywhere in India.',
  'Urban households belonging to EWS (income up to ₹3 lakh), LIG (₹3–6 lakh), or MIG (₹6–9 lakh) without a pucca house.',
  'Central assistance / interest subsidy for construction, enhancement, or purchase of an affordable pucca house.',
  'Apply online on the PMAY-U portal or through Urban Local Bodies (ULB) / CSC with Aadhaar and income proof.',
  '["identity_proof", "income_certificate", "bank_passbook", "domicile_certificate"]'::jsonb,
  'https://pmaymis.gov.in/PMAYMIS2_2024/PmayDefault.aspx',
  'PMAY-Urban Official Portal',
  TRUE
),
(
  'pmay-gramin',
  'Pradhan Mantri Awas Yojana – Gramin (PMAY-G)',
  'प्रधानमंत्री आवास योजना – ग्रामीण',
  'Ministry of Rural Development',
  'central',
  'All India',
  'Housing & Shelter',
  'Rural housing scheme supporting houseless families and families living in kutcha/dilapidated houses identified through SECC 2011 / Awaas+ lists.',
  'Rural households identified under SECC housing deprivation criteria without a pucca house.',
  'Financial assistance of ₹1.20 lakh in plain areas and ₹1.30 lakh in hilly/difficult areas, plus convergence with MGNREGA and Swachh Bharat.',
  'Beneficiaries are verified via Gram Sabha from SECC/Awaas+ lists and registered at Block/Gram Panchayat office.',
  '["identity_proof", "bpl_card", "bank_passbook", "domicile_certificate"]'::jsonb,
  'https://pmayg.dord.gov.in/',
  'PMAY-Gramin Official Portal',
  TRUE
),
(
  'ayushman-bharat-pmjay',
  'Ayushman Bharat – Pradhan Mantri Jan Arogya Yojana (AB-PMJAY)',
  'आयुष्मान भारत – प्रधानमंत्री जन आरोग्य योजना',
  'National Health Authority, Ministry of Health and Family Welfare',
  'central',
  'All India',
  'Healthcare & Insurance',
  'Public health assurance scheme offering cashless secondary and tertiary hospitalization coverage to socio-economically vulnerable families.',
  'Eligible SECC 2011 / BPL / Antyodaya / eligible state-extended beneficiary families.',
  'Health cover of up to ₹5 lakh per family per year for secondary and tertiary care hospitalization across empanelled hospitals.',
  'Check eligibility on beneficiary.nha.gov.in using mobile/ration card/SECC ID and complete Ayushman Card e-KYC.',
  '["identity_proof", "bpl_card", "domicile_certificate"]'::jsonb,
  'https://pmjay.gov.in/',
  'National Health Authority (PM-JAY)',
  TRUE
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  name_hi = EXCLUDED.name_hi,
  description = EXCLUDED.description,
  benefits_summary = EXCLUDED.benefits_summary,
  required_documents = EXCLUDED.required_documents,
  official_url = EXCLUDED.official_url,
  last_retrieved_at = NOW();

-- ============================================================================
-- Deterministic Criteria Rules for seed schemes
-- ============================================================================
WITH s AS (
  SELECT id, slug FROM public.schemes
)
INSERT INTO public.scheme_criteria (scheme_id, criterion_key, label, operator, expected_value, is_mandatory, source_reference)
-- CSSS
SELECT id, 'is_student', 'Must be a regular college/university student', 'boolean_true', 'true'::jsonb, TRUE, 'https://scholarships.gov.in/' FROM s WHERE slug = 'nsp-central-sector-scholarship'
UNION ALL
SELECT id, 'annual_family_income', 'Gross annual family income up to ₹4,50,000', 'lte', '450000'::jsonb, TRUE, 'https://scholarships.gov.in/' FROM s WHERE slug = 'nsp-central-sector-scholarship'
UNION ALL
SELECT id, 'education_level', 'Enrolled in undergraduate, postgraduate, or eligible higher education', 'in', '["undergraduate", "postgraduate", "diploma", "higher_secondary_passed"]'::jsonb, TRUE, 'https://scholarships.gov.in/' FROM s WHERE slug = 'nsp-central-sector-scholarship'

-- MP Post Matric SC
UNION ALL
SELECT id, 'state', 'Domiciled in Madhya Pradesh', 'eq', '"Madhya Pradesh"'::jsonb, TRUE, 'https://hescholarship.mp.gov.in/' FROM s WHERE slug = 'mp-post-matric-scholarship-sc'
UNION ALL
SELECT id, 'social_category', 'Belongs to Scheduled Caste (SC) category', 'eq', '"SC"'::jsonb, TRUE, 'https://hescholarship.mp.gov.in/' FROM s WHERE slug = 'mp-post-matric-scholarship-sc'
UNION ALL
SELECT id, 'is_student', 'Enrolled in post-matriculation course', 'boolean_true', 'true'::jsonb, TRUE, 'https://hescholarship.mp.gov.in/' FROM s WHERE slug = 'mp-post-matric-scholarship-sc'
UNION ALL
SELECT id, 'annual_family_income', 'Annual family income up to ₹6,00,000 for full fee reimbursement', 'lte', '600000'::jsonb, TRUE, 'https://hescholarship.mp.gov.in/' FROM s WHERE slug = 'mp-post-matric-scholarship-sc'

-- MP Post Matric OBC
UNION ALL
SELECT id, 'state', 'Domiciled in Madhya Pradesh', 'eq', '"Madhya Pradesh"'::jsonb, TRUE, 'https://hescholarship.mp.gov.in/' FROM s WHERE slug = 'mp-post-matric-scholarship-obc'
UNION ALL
SELECT id, 'social_category', 'Belongs to OBC category', 'eq', '"OBC"'::jsonb, TRUE, 'https://hescholarship.mp.gov.in/' FROM s WHERE slug = 'mp-post-matric-scholarship-obc'
UNION ALL
SELECT id, 'is_student', 'Enrolled in post-matriculation course', 'boolean_true', 'true'::jsonb, TRUE, 'https://hescholarship.mp.gov.in/' FROM s WHERE slug = 'mp-post-matric-scholarship-obc'
UNION ALL
SELECT id, 'annual_family_income', 'Annual family income up to ₹3,00,000', 'lte', '300000'::jsonb, TRUE, 'https://hescholarship.mp.gov.in/' FROM s WHERE slug = 'mp-post-matric-scholarship-obc'

-- MP Post Matric ST
UNION ALL
SELECT id, 'state', 'Domiciled in Madhya Pradesh', 'eq', '"Madhya Pradesh"'::jsonb, TRUE, 'https://www.tribal.mp.gov.in/MPTAAS' FROM s WHERE slug = 'mp-post-matric-scholarship-st-mptaas'
UNION ALL
SELECT id, 'social_category', 'Belongs to Scheduled Tribe (ST) category', 'eq', '"ST"'::jsonb, TRUE, 'https://www.tribal.mp.gov.in/MPTAAS' FROM s WHERE slug = 'mp-post-matric-scholarship-st-mptaas'
UNION ALL
SELECT id, 'is_student', 'Enrolled in post-matriculation course', 'boolean_true', 'true'::jsonb, TRUE, 'https://www.tribal.mp.gov.in/MPTAAS' FROM s WHERE slug = 'mp-post-matric-scholarship-st-mptaas'
UNION ALL
SELECT id, 'annual_family_income', 'Annual family income up to ₹2,50,000', 'lte', '250000'::jsonb, TRUE, 'https://www.tribal.mp.gov.in/MPTAAS' FROM s WHERE slug = 'mp-post-matric-scholarship-st-mptaas'

-- PM-KISAN
UNION ALL
SELECT id, 'is_farmer', 'Landholding farmer family', 'boolean_true', 'true'::jsonb, TRUE, 'https://pmkisan.gov.in/' FROM s WHERE slug = 'pm-kisan-samman-nidhi'
UNION ALL
SELECT id, 'employment_category', 'Not a regular Central/State Government officer (subject to exclusion list)', 'neq', '"government_employee"'::jsonb, TRUE, 'https://pmkisan.gov.in/' FROM s WHERE slug = 'pm-kisan-samman-nidhi'

-- PMAY Urban
UNION ALL
SELECT id, 'annual_family_income', 'Annual household income up to ₹9,00,000 (EWS/LIG/MIG)', 'lte', '900000'::jsonb, TRUE, 'https://pmaymis.gov.in/PMAYMIS2_2024/PmayDefault.aspx' FROM s WHERE slug = 'pmay-urban'
UNION ALL
SELECT id, 'age', 'Applicant must be an adult (18+ years)', 'gte', '18'::jsonb, TRUE, 'https://pmaymis.gov.in/PMAYMIS2_2024/PmayDefault.aspx' FROM s WHERE slug = 'pmay-urban'

-- PMAY Gramin
UNION ALL
SELECT id, 'is_bpl', 'Financially vulnerable / SECC-listed rural household', 'boolean_true', 'true'::jsonb, FALSE, 'https://pmayg.dord.gov.in/' FROM s WHERE slug = 'pmay-gramin'
UNION ALL
SELECT id, 'age', 'Applicant must be an adult (18+ years)', 'gte', '18'::jsonb, TRUE, 'https://pmayg.dord.gov.in/' FROM s WHERE slug = 'pmay-gramin'

-- Ayushman Bharat
UNION ALL
SELECT id, 'is_bpl', 'SECC / BPL / Antyodaya eligible household', 'boolean_true', 'true'::jsonb, FALSE, 'https://pmjay.gov.in/' FROM s WHERE slug = 'ayushman-bharat-pmjay'
ON CONFLICT (scheme_id, criterion_key, operator) DO NOTHING;
