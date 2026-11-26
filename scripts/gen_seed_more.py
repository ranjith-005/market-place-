"""Generate supabase/seed_more.sql: extra fictional firms covering every service line.

Runs after seed.sql. Categories are looked up by slug, every insert is idempotent, and all
names, clients, reviewers and numbers are invented demo data.
"""
import json
import random
import uuid
from datetime import date, timedelta
from pathlib import Path

random.seed(11)

GROUPS = {
    "development": ["web-development", "mobile-app-development", "software-development", "ecommerce-development", "custom-software", "enterprise-apps", "api-development", "iot-development", "ar-vr-development", "blockchain", "wearable-apps", "low-code", "app-testing", "app-support", "game-development", "devops"],
    "marketing": ["seo", "digital-marketing", "social-media-marketing", "ppc", "advertising", "public-relations", "content-marketing", "email-marketing", "marketing-strategy", "market-research", "media-buying", "event-marketing", "influencer-marketing", "affiliate-marketing", "conversion-optimization", "video-marketing", "sms-marketing", "demand-generation", "account-based-marketing", "ecommerce-marketing", "fractional-cmo"],
    "design": ["ui-ux-design", "branding", "web-design", "video-production", "graphic-design", "logo-design", "product-design", "packaging-design", "print-design", "illustration", "animation", "photography", "audio-production", "copywriting"],
    "it-services": ["cloud-consulting", "cybersecurity", "managed-it", "data-analytics", "it-strategy", "systems-integration", "erp-consulting", "crm-consulting", "it-staff-augmentation", "network-infrastructure", "help-desk", "backup-recovery", "penetration-testing", "compliance-consulting"],
    "ai": ["ai-development", "machine-learning", "chatbots", "data-engineering", "ai-consulting", "generative-ai", "ai-agents", "computer-vision", "nlp", "bi-dashboards", "data-labeling", "robotic-process-automation"],
    "business-services": ["accounting", "hr-services", "bpo", "translation", "customer-support", "call-center", "back-office", "virtual-assistants", "recruiting", "payroll", "corporate-training", "management-consulting", "transcription"],
    "finance": ["bookkeeping", "tax-services", "audit-assurance", "financial-planning", "fractional-cfo", "mergers-acquisitions"],
    "legal": ["corporate-law", "intellectual-property", "employment-law", "contract-law", "immigration-law", "data-privacy-law"],
    "logistics": ["freight-forwarding", "warehousing", "fulfillment", "supply-chain-consulting", "procurement", "manufacturing"],
    "real-estate": ["commercial-brokerage", "property-management", "facility-management", "office-design", "coworking"],
}
GROUP_NAME = {"development": "development", "marketing": "marketing", "design": "design", "it-services": "IT services", "ai": "AI and data",
              "business-services": "business services", "finance": "finance and accounting", "legal": "legal", "logistics": "logistics", "real-estate": "real estate services"}
# firms per group: the newest groups get more so their directories fill up
QUOTA = {"development": 5, "marketing": 5, "design": 4, "it-services": 4, "ai": 4, "business-services": 4, "finance": 4, "legal": 4, "logistics": 3, "real-estate": 3}

PREFIX = ["Larkspur", "Fenwick", "Cobalt", "Juniper", "Meridian", "Saltmarsh", "Redwood", "Lantern", "Granite", "Wren",
          "Halcyon", "Birchwood", "Sable", "Marigold", "Tidewater", "Falcon", "Ivory", "Kestrel", "Linden", "Monsoon", "Basalt", "Hollow"]
SUFFIX = {"development": ["Software", "Code", "Apps", "Engineering"], "marketing": ["Growth", "Media", "Marketing", "Reach"],
          "design": ["Design", "Studio", "Creative"], "it-services": ["IT", "Cloud", "Networks", "Secure"], "ai": ["AI", "Data", "Intelligence"],
          "business-services": ["Services", "Outsourcing", "Support"], "finance": ["Accounting", "Advisory", "Finance"],
          "legal": ["Legal", "Law", "Counsel"], "logistics": ["Logistics", "Freight", "Supply"], "real-estate": ["Property", "Spaces", "Realty"]}
CITIES = [("Bengaluru", "India"), ("Kochi", "India"), ("Hyderabad", "India"), ("Chennai", "India"), ("Pune", "India"), ("Mumbai", "India"),
          ("Austin", "United States"), ("Chicago", "United States"), ("Denver", "United States"), ("London", "United Kingdom"),
          ("Manchester", "United Kingdom"), ("Berlin", "Germany"), ("Lisbon", "Portugal"), ("Toronto", "Canada"), ("Dubai", "UAE"),
          ("Singapore", "Singapore"), ("Warsaw", "Poland"), ("Sydney", "Australia")]
ZONE = {"India": "UTC+5:30 India", "United States": "UTC-5 Eastern", "United Kingdom": "UTC+0 London", "Germany": "UTC+1 Central Europe",
        "Portugal": "UTC+0 London", "Canada": "UTC-5 Eastern", "UAE": "UTC+4 Gulf", "Singapore": "UTC+8 Singapore", "Poland": "UTC+1 Central Europe", "Australia": "UTC+10 Sydney"}
FIRST = ["Anika", "Marcus", "Divya", "Hugo", "Shreya", "Elena", "Yusuf", "Clara", "Arjun", "Maya", "Felix", "Zara", "Rohan", "Ines", "Leo", "Tara"]
LAST = ["Rao", "Bennett", "Pillai", "Weber", "Joshi", "Costa", "Khan", "Moreau", "Varma", "Lund", "Ortiz", "Sato"]
TITLES = ["CEO", "Founder", "CTO", "COO", "Head of Marketing", "Finance Director", "Operations Manager", "Product Lead", "General Counsel", "HR Director"]
CLIENTS = ["Bayleaf Hotels", "Corva Health", "Northgate Supplies", "Plume Cosmetics", "Tallow & Co", "Arcway Transit", "Skylark Schools",
           "Quarry Foods", "Lumio Fintech", "Petal Florists", "Driftwood Apparel", "Keystone Builders", "Orchid Diagnostics", "Vantage Motors",
           "Hearth Furniture", "Mosaic Media", "Tern Airlines", "Copperleaf Farms", "Beacon Insurance", "Fable Games"]
INDUSTRIES = ["Healthcare & medical", "Retail", "Financial services", "Education", "eCommerce", "Manufacturing", "Real estate",
              "Hospitality & leisure", "Information technology", "Supply chain, logistics & transport", "Media", "Consumer products"]
SIZES = ["Small business (under $10M)", "Midmarket ($10M - $1B)", "Enterprise (over $1B)"]
LANGS = ["English", "Hindi", "Malayalam", "Tamil", "Spanish", "German", "Portuguese", "Arabic", "Polish", "French"]
TEAM = ["2-9", "10-49", "50-249", "250-999"]
RATE = ["<25", "25-49", "50-99", "100-149", "150-199"]
STORY = ["We started as two people and one client, and still run every project with a named lead from start to finish.",
         "Our team came out of in-house roles, so we work the way we wished agencies had worked with us: plain updates and no surprises.",
         "We keep the team small on purpose. Every client talks to the people doing the work, not an account manager.",
         "We measure ourselves on what changes for the client after launch, and we publish our process so you can hold us to it."]
OUTCOMES = ["They hit every milestone and the handover was clean.", "Clear communication throughout; a few weeks late but worth it.",
            "Strong team. We renewed for another year.", "Good results overall, though we had to push on reporting.",
            "They understood our business quickly and made sensible calls without hand-holding.", "Solid work and fair pricing; we'd hire them again."]


def q(s):
    return "null" if s is None else "'" + str(s).replace("'", "''") + "'"


def nice(slug):
    words = {"seo": "SEO", "ppc": "PPC", "bpo": "BPO", "hr": "HR", "it": "IT", "ai": "AI", "ui": "UI/UX", "ux": "", "erp": "ERP", "crm": "CRM",
             "api": "API", "iot": "IoT", "ar": "AR/VR", "vr": "", "nlp": "NLP", "bi": "BI", "cfo": "CFO", "cmo": "CMO", "qa": "QA", "sms": "SMS"}
    return " ".join(w for w in (words.get(p, p.capitalize()) for p in slug.split("-")) if w)


lines = ["-- generated by scripts/gen_seed_more.py — all data is fictional; safe to re-run", "begin;"]
used = set()
today = date(2026, 11, 26)
total_reviews = 0

for group, n in QUOTA.items():
    # deal the group's service lines round-robin so every one is covered at least once
    pool = GROUPS[group][:]
    random.shuffle(pool)
    per = -(-len(pool) // n)
    for i in range(n):
        while True:
            name = f"{random.choice(PREFIX)} {random.choice(SUFFIX[group])}"
            if name not in used:
                used.add(name)
                break
        slug = name.lower().replace(" ", "-").replace("&", "and")
        pid = str(uuid.UUID(int=random.getrandbits(128)))
        city, country = random.choice(CITIES)
        picks = pool[i * per:(i + 1) * per] or random.sample(GROUPS[group], k=2)
        picks = picks[:5]
        weights = [random.randint(2, 10) for _ in picks]
        pcts = [max(10, round(100 * w / sum(weights) / 5) * 5) for w in weights]
        pcts[0] += 100 - sum(pcts)
        services_text = ", ".join(nice(p).lower() for p in picks)
        industries = random.sample(INDUSTRIES, k=2)
        ind_split = json.dumps([{"name": industries[0], "pct": 60}, {"name": industries[1], "pct": 40}])
        client_split = json.dumps([{"name": s, "pct": p} for s, p in zip(SIZES, random.choice([[50, 40, 10], [70, 30, 0], [20, 60, 20], [100, 0, 0]])) if p])
        langs = "{" + ",".join(sorted({"English", *random.sample(LANGS, 2)})) + "}"
        tier = random.choices(["none", "verified", "premier"], weights=[5, 3, 1])[0]
        team = random.choice(TEAM)
        lines.append(
            "insert into public.providers (id, slug, name, tagline, description, website, sales_email, hq_city, hq_country, team_size, hourly_rate, "
            "min_project, founded, verified_tier, published, submitted_at, onboarding_step, story, languages, timezone, industries, client_split, linkedin_url) values ("
            f"{q(pid)}, {q(slug)}, {q(name)}, {q(f'{nice(picks[0])} for growing companies'[:50])}, "
            f"{q(f'{name} is a fictional {GROUP_NAME[group]} firm in {city}, used as demo data on Vettd. The team works on {services_text} for clients in {industries[0].lower()} and {industries[1].lower()}.')}, "
            f"{q('https://' + slug + '.example')}, {q('hello@' + slug + '.example')}, {q(city)}, {q(country)}, {q(team)}, {q(random.choice(RATE))}, "
            f"{random.choice([1000, 5000, 10000, 25000])}, {random.randint(2008, 2023)}, {q(tier)}, true, now(), 6, {q(random.choice(STORY))}, "
            f"{q(langs)}, {q(ZONE[country])}, {q(ind_split)}::jsonb, {q(client_split)}::jsonb, {q('https://www.linkedin.com/company/' + slug + '-example')}) "
            "on conflict (slug) do nothing;"
        )
        lines.append(f"insert into public.provider_locations (provider_id, is_hq, country, city, employees, position) select {q(pid)}, true, {q(country)}, {q(city)}, {q(team)}, 0 "
                     f"where exists (select 1 from public.providers where id = {q(pid)}) and not exists (select 1 from public.provider_locations where provider_id = {q(pid)});")
        for child, pct in zip(picks, pcts):
            lines.append(f"insert into public.provider_services (provider_id, category_id, focus_pct) select {q(pid)}, id, {pct} from public.categories "
                         f"where slug = {q(child)} and exists (select 1 from public.providers where id = {q(pid)}) on conflict do nothing;")
        lines.append(f"insert into public.provider_packages (provider_id, name, price_from, duration, includes, position) select {q(pid)}, "
                     f"{q(nice(picks[0]) + ' starter')}, {random.choice([1500, 3000, 6000, 12000])}, {q(random.choice(['2 weeks', '1 month', '6 weeks']))}, "
                     f"{q('Scoping, delivery and a handover call')}, 0 where exists (select 1 from public.providers where id = {q(pid)}) "
                     f"and not exists (select 1 from public.provider_packages where provider_id = {q(pid)});")
        client = random.choice(CLIENTS)
        lines.append(
            "insert into public.portfolio_items (provider_id, title, client_name, client_industry, summary, challenge, outcome, budget, category_id, service_ids, started_on, ended_on) "
            f"select {q(pid)}, {q(nice(picks[0]) + ' for ' + client)}, {q(client)}, {q(industries[0])}, "
            f"{q('Fictional case study: we scoped the work with the client, delivered in stages and trained their team to run it.')}, "
            f"{q(client + ' needed outside help with ' + nice(picks[0]).lower() + ' to hit a deadline their in-house team could not meet.')}, "
            f"{q(random.choice(['Delivered two weeks early.', 'Cut monthly costs by about a fifth.', 'Doubled qualified enquiries in a quarter.', 'Launched on time across three markets.']))}, "
            f"{random.choice([8000, 22000, 48000, 95000])}, c.id, array[c.id], {q(today - timedelta(days=400))}, {q(today - timedelta(days=120))} "
            f"from public.categories c where c.slug = {q(picks[0])} and exists (select 1 from public.providers where id = {q(pid)}) "
            f"and not exists (select 1 from public.portfolio_items where provider_id = {q(pid)});"
        )
        quality = random.uniform(3.6, 5.0)
        for reviewer_co in random.sample(CLIENTS, k=random.randint(1, 6)):
            r = lambda: max(1, min(5, round(random.gauss(quality, 0.5))))
            created = today - timedelta(days=random.randint(10, 700))
            svc = random.choice(picks)
            lines.append(
                "insert into public.reviews (provider_id, reviewer_name, reviewer_title, reviewer_company, project_title, service_category_id, project_budget, project_months, "
                "rating_quality, rating_schedule, rating_cost, rating_refer, background, outcome, status, verified, project_ended_on, created_at) "
                f"select {q(pid)}, {q(random.choice(FIRST) + ' ' + random.choice(LAST)[0] + '.')}, {q(random.choice(TITLES))}, {q(reviewer_co)}, "
                f"{q(nice(svc) + ' for ' + reviewer_co)}, c.id, {random.choice([5000, 15000, 40000, 90000])}, {random.randint(1, 14)}, {r()}, {r()}, {r()}, {r()}, "
                f"{q('Demo review. We hired them for ' + nice(svc).lower() + ' because we did not have the skills in-house and needed it done this year.')}, "
                f"{q(random.choice(OUTCOMES))}, 'published', {str(random.random() < 0.65).lower()}, {q(created - timedelta(days=14))}, {q(created.isoformat())} "
                f"from public.categories c where c.slug = {q(svc)} and exists (select 1 from public.providers where id = {q(pid)}) "
                f"and not exists (select 1 from public.reviews where provider_id = {q(pid)} and reviewer_company = {q(reviewer_co)});"
            )
            total_reviews += 1

lines.append("commit;")
Path(__file__).resolve().parent.parent.joinpath("supabase", "seed_more.sql").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"providers={len(used)} reviews={total_reviews}")
