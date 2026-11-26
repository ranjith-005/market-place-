-- A fuller service taxonomy: more lines in each group, plus four new groups.
select setval(pg_get_serial_sequence('categories', 'id'), (select max(id) from categories));

insert into categories (slug, name, parent_id) values
  ('finance', 'Finance & Accounting', null),
  ('legal', 'Legal Services', null),
  ('logistics', 'Logistics & Supply Chain', null),
  ('real-estate', 'Real Estate Services', null)
on conflict (slug) do nothing;

with lines(parent, slug, name) as (values
  -- development
  ('development', 'custom-software', 'Custom Software Development'),
  ('development', 'enterprise-apps', 'Enterprise App Modernization'),
  ('development', 'api-development', 'API Development'),
  ('development', 'iot-development', 'IoT Development'),
  ('development', 'ar-vr-development', 'AR/VR Development'),
  ('development', 'blockchain', 'Blockchain Development'),
  ('development', 'wearable-apps', 'Wearable App Development'),
  ('development', 'low-code', 'Low-Code Development'),
  ('development', 'app-testing', 'Application Testing & QA'),
  ('development', 'app-support', 'Application Maintenance & Support'),
  ('development', 'game-development', 'Game Development'),
  ('development', 'devops', 'DevOps'),
  -- marketing
  ('marketing', 'advertising', 'Advertising'),
  ('marketing', 'public-relations', 'Public Relations'),
  ('marketing', 'content-marketing', 'Content Marketing'),
  ('marketing', 'email-marketing', 'Email Marketing'),
  ('marketing', 'marketing-strategy', 'Marketing Strategy'),
  ('marketing', 'market-research', 'Market Research'),
  ('marketing', 'media-buying', 'Media Planning & Buying'),
  ('marketing', 'event-marketing', 'Event Marketing'),
  ('marketing', 'influencer-marketing', 'Influencer Marketing'),
  ('marketing', 'affiliate-marketing', 'Affiliate Marketing'),
  ('marketing', 'conversion-optimization', 'Conversion Optimization'),
  ('marketing', 'video-marketing', 'Video Marketing'),
  ('marketing', 'sms-marketing', 'SMS Marketing'),
  ('marketing', 'demand-generation', 'Demand Generation'),
  ('marketing', 'account-based-marketing', 'Account-Based Marketing'),
  ('marketing', 'ecommerce-marketing', 'Ecommerce Marketing'),
  ('marketing', 'fractional-cmo', 'Fractional CMO'),
  -- design
  ('design', 'graphic-design', 'Graphic Design'),
  ('design', 'logo-design', 'Logo Design'),
  ('design', 'product-design', 'Product Design'),
  ('design', 'packaging-design', 'Packaging Design'),
  ('design', 'print-design', 'Print Design'),
  ('design', 'illustration', 'Illustration'),
  ('design', 'animation', 'Animation & Motion Graphics'),
  ('design', 'photography', 'Photography'),
  ('design', 'audio-production', 'Audio Production'),
  ('design', 'copywriting', 'Copywriting'),
  -- it services
  ('it-services', 'it-strategy', 'IT Strategy Consulting'),
  ('it-services', 'systems-integration', 'Systems Integration'),
  ('it-services', 'erp-consulting', 'ERP Consulting'),
  ('it-services', 'crm-consulting', 'CRM Consulting'),
  ('it-services', 'it-staff-augmentation', 'IT Staff Augmentation'),
  ('it-services', 'network-infrastructure', 'Network Infrastructure'),
  ('it-services', 'help-desk', 'Help Desk Support'),
  ('it-services', 'backup-recovery', 'Backup & Disaster Recovery'),
  ('it-services', 'penetration-testing', 'Penetration Testing'),
  ('it-services', 'compliance-consulting', 'Compliance Consulting'),
  -- ai & data
  ('ai', 'ai-consulting', 'AI Consulting'),
  ('ai', 'generative-ai', 'Generative AI'),
  ('ai', 'ai-agents', 'AI Agents'),
  ('ai', 'computer-vision', 'Computer Vision'),
  ('ai', 'nlp', 'Natural Language Processing'),
  ('ai', 'bi-dashboards', 'Business Intelligence'),
  ('ai', 'data-labeling', 'Data Labeling'),
  ('ai', 'robotic-process-automation', 'Robotic Process Automation'),
  -- business services
  ('business-services', 'customer-support', 'Customer Support Outsourcing'),
  ('business-services', 'call-center', 'Call Center Services'),
  ('business-services', 'back-office', 'Back Office Outsourcing'),
  ('business-services', 'virtual-assistants', 'Virtual Assistants'),
  ('business-services', 'recruiting', 'Recruiting'),
  ('business-services', 'payroll', 'Payroll Services'),
  ('business-services', 'corporate-training', 'Corporate Training & Coaching'),
  ('business-services', 'management-consulting', 'Management Consulting'),
  ('business-services', 'transcription', 'Transcription'),
  -- finance
  ('finance', 'bookkeeping', 'Bookkeeping'),
  ('finance', 'tax-services', 'Tax Services'),
  ('finance', 'audit-assurance', 'Audit & Assurance'),
  ('finance', 'financial-planning', 'Financial Planning & Analysis'),
  ('finance', 'fractional-cfo', 'Fractional CFO'),
  ('finance', 'mergers-acquisitions', 'Mergers & Acquisitions Advisory'),
  -- legal
  ('legal', 'corporate-law', 'Corporate Law'),
  ('legal', 'intellectual-property', 'Intellectual Property'),
  ('legal', 'employment-law', 'Employment Law'),
  ('legal', 'contract-law', 'Contract Law'),
  ('legal', 'immigration-law', 'Immigration Law'),
  ('legal', 'data-privacy-law', 'Data Privacy Law'),
  -- logistics
  ('logistics', 'freight-forwarding', 'Freight Forwarding'),
  ('logistics', 'warehousing', 'Warehousing'),
  ('logistics', 'fulfillment', 'Ecommerce Fulfillment'),
  ('logistics', 'supply-chain-consulting', 'Supply Chain Consulting'),
  ('logistics', 'procurement', 'Procurement Services'),
  ('logistics', 'manufacturing', 'Contract Manufacturing'),
  -- real estate
  ('real-estate', 'commercial-brokerage', 'Commercial Brokerage'),
  ('real-estate', 'property-management', 'Property Management'),
  ('real-estate', 'facility-management', 'Facility Management'),
  ('real-estate', 'office-design', 'Office Design & Fit-Out'),
  ('real-estate', 'coworking', 'Coworking Space')
)
insert into categories (slug, name, parent_id)
select l.slug, l.name, p.id from lines l join categories p on p.slug = l.parent
on conflict (slug) do nothing;
