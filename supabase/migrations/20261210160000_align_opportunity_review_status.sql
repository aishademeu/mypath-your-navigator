-- Keep the database workflow aligned with the catalogue's explicit needs_review state.
-- Public discovery remains restricted to status = 'approved' by existing RLS policies.

ALTER TABLE public.opportunities
  DROP CONSTRAINT IF EXISTS opportunities_status_check;

ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_status_check
  CHECK (status IN ('approved', 'pending_review', 'rejected', 'expired', 'hidden', 'needs_review'));

-- Annual estimates are not confirmed current-cycle deadlines. They must not
-- appear in public discovery until a human verifies the current intake.
UPDATE public.opportunities
SET status = 'needs_review',
    updated_at = now()
WHERE status = 'approved'
  AND deadline_type = 'annual_estimate';

-- Synchronize the current audited catalogue's manually quarantined records,
-- including items whose review status is not driven by deadline_type alone.
UPDATE public.opportunities
SET status = 'needs_review',
    updated_at = now()
WHERE slug IN (
  'nu-summer-camp-2027',
  'issai-research-fellowship-2027',
  'indrive-beginit-2027',
  'daryn-scientific-projects-competition-2027',
  'kaznu-junior-science-lab-2027',
  'nis-science-projects-fair-2027',
  'wro-kazakhstan-robotics-2027',
  'silkway-math-olympiad-2027',
  'zhas-project-youth-grants-2027',
  'microsoft-imagine-cup-junior-2027',
  'breakthrough-junior-challenge-2027',
  'world-robot-olympiad-global-2027',
  'regeneron-isef-science-fair-2027',
  'international-olympiad-informatics-2027',
  'international-mathematical-olympiad-2027',
  'international-physics-olympiad-2027',
  'international-chemistry-olympiad-2027',
  'international-biology-olympiad-2027',
  'egoi-girls-informatics-olympiad-2027',
  'rise-global-initiative-2027',
  'the-diana-award-2027',
  'world-science-scholars-2027',
  'pioneer-academics-research-2027',
  'mit-rsi-research-science-institute-2027',
  'international-philosophy-olympiad-2027',
  'world-schools-debating-2027',
  'bow-seat-ocean-awareness-2027',
  'nasa-space-apps-challenge-2027',
  'apio-asia-pacific-informatics-2027',
  'apmo-asian-pacific-mathematics-2027',
  'apho-asian-physics-olympiad-2027',
  'international-economics-olympiad-2027',
  'samsung-solve-for-tomorrow-kz-2027',
  'queens-commonwealth-essay-competition-2027',
  'mendeleev-chemistry-olympiad-2027',
  'middle-european-math-olympiad-2027',
  'nordic-baltic-physics-olympiad-2027',
  'stanford-aimi-summer-health-ai-2027',
  'kndc-kazakhstan-debate-league-2027',
  'carc-central-asian-robotics-2027',
  'al-farabi-math-olympiad-kz-2027',
  'un-youth-delegate-program-2027',
  'one-young-world-2027',
  'junior-g20-y20-summit-2027',
  'flex-program-2027',
  'google-cssi-2027',
  'international-physics-tournament-2027',
  'icpc-international-collegiate-programming-2027',
  'google-science-fair-2027',
  'shad-yandex-summer-school-2027',
  'innopolis-summer-school-2027',
  'central-asia-olympiad-informatics-caoi-2027',
  'cis-olympiad-mathematics-2027',
  'bolashak-scholarship-kz-2027',
  'nis-innovation-forum-kz-2027',
  'young-inventors-award-wipo-2027',
  'ucu-ukrainian-catholic-uni-summer-2027',
  'kazakhtelecom-it-olympiad-2027',
  'rsa-student-design-awards-2027',
  'international-essay-competition-essay-2027',
  'global-student-entrepreneur-awards-2027',
  'global-youth-science-hackathon-2027',
  'international-olympiad-astronomy-astrophysics-2027',
  'international-olympiad-earth-science-ieso-2027',
  'nazarbayev-university-research-expo-2027',
  'kimep-university-essay-competition-kz-2027',
  'baluan-sholak-sport-culture-award-kz-2027',
  'international-genetically-engineered-machine-igem-2027',
  'cyber-patriot-program-online-2027',
  'international-economics-olympiad-ieo-individual-2027',
  'hult-prize-high-school-2027',
  'young-investor-olympiad-2027',
  'nazarbayev-university-summer-intensive-2027',
  'kazakhstanrobotics-national-olympiad-2027',
  'kbtu-open-day-research-kz-2027',
  'atyrau-engineering-olympiad-kz-2027',
  'google-women-techmakers-scholars-2027',
  'women-in-data-science-wids-datathon-2027',
  'aga-khan-foundation-scholarship-2027',
  'central-asia-scholarship-daad-2027',
  'joint-japan-world-bank-scholarship-2027',
  'international-olympiad-linguistics-iol-2027',
  'mathematical-kangaroo-kz-2027'
);
