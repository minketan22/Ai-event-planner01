const templates = [
  {
    id: 'wedding',
    name: 'Wedding',
    emoji: '💍',
    description: 'A joyful Indian wedding with every celebration thoughtfully timed.',
    defaults: { eventType: 'Traditional Indian wedding', guestCount: 250, budget: 1500000, vibe: 'Elegant, warm, and celebratory' },
    aiHints: 'Plan around the muhurat and coordinate with the pandit before finalizing the run of show. Consider the haldi, mehendi, sangeet, baraat, pheras, reception, guest welcome, and family photo moments as separate segments where relevant. Include Indian vendor categories such as catering, decor, photography, makeup, mehendi artists, sound and lighting, transport, and pandit services. Account for dietary preferences, weather backup, elderly guests, baraat logistics, and realistic setup and teardown time.',
    starterChecklist: [
      'Confirm wedding date, muhurat, and pandit availability',
      'Set the guest list and family RSVP process',
      'Book the venue and review ceremony restrictions',
      'Reserve caterer and finalize vegetarian or non-vegetarian menus',
      'Book decorator for mandap, stage, floral work, and lighting',
      'Book photographer and videographer',
      'Book makeup artist, mehendi artists, and styling team',
      'Plan and book haldi, mehendi, sangeet, and baraat requirements',
      'Arrange sound, DJ, dhol, and event power backup',
      'Plan baraat route, transport, parking, and guest reception',
      'Finalize invitations, RSVP link, and accommodation details',
      'Confirm outfits, jewellery, gifts, and ceremony supplies',
      'Prepare family photo lists and ceremony responsibilities',
      'Complete final vendor walkthrough and payment schedule',
      'Pack emergency kits, documents, medicines, and hospitality supplies'
    ],
    budgetCategories: [
      { category: 'Venue', weight: 20 }, { category: 'Catering', weight: 25 }, { category: 'Decor and flowers', weight: 15 },
      { category: 'Photography and video', weight: 10 }, { category: 'Music and lighting', weight: 8 }, { category: 'Clothing and beauty', weight: 10 },
      { category: 'Transport and accommodation', weight: 7 }, { category: 'Invitations and gifts', weight: 5 }
    ]
  },
  {
    id: 'engagement',
    name: 'Engagement',
    emoji: '💫',
    description: 'An intimate ring ceremony with family, food, and polished details.',
    defaults: { eventType: 'Indian engagement ceremony', guestCount: 80, budget: 250000, vibe: 'Intimate, stylish, and family-focused' },
    aiHints: 'Include the ring exchange, family introductions, blessings, couple photos, and a short welcome or toast in the agenda. Check whether the family wants a muhurat, priest, regional ritual, or vegetarian-only menu. Recommend venue, decor, catering, photography, makeup, music, invitation, and return-gift vendors appropriate for a smaller gathering. Avoid over-programming the event and leave time for mingling, photos, and elders.',
    starterChecklist: [
      'Confirm ceremony date and auspicious timing if required',
      'Finalize guest list and collect family contacts',
      'Book venue, banquet hall, or home setup',
      'Choose ring exchange stage and seating layout',
      'Book caterer and finalize snacks, meal, and beverages',
      'Arrange floral decor, backdrop, and table styling',
      'Book photographer and short-form video coverage',
      'Book makeup, hair, and styling appointments',
      'Select engagement outfits and coordinate family colours',
      'Plan music, welcome, speeches, and ring ceremony cues',
      'Send invitations and track RSVPs',
      'Order cake, sweets, favours, or return gifts',
      'Prepare rings, trays, garlands, and ceremony supplies',
      'Confirm vendor arrival times and final headcount',
      'Create a family photo list and day-of contact sheet'
    ],
    budgetCategories: [
      { category: 'Venue', weight: 20 }, { category: 'Catering', weight: 25 }, { category: 'Decor and flowers', weight: 15 },
      { category: 'Photography', weight: 12 }, { category: 'Clothing and beauty', weight: 10 }, { category: 'Music and AV', weight: 5 },
      { category: 'Invitations and gifts', weight: 8 }, { category: 'Contingency', weight: 5 }
    ]
  },
  {
    id: 'diwali-party',
    name: 'Diwali Party',
    emoji: '🪔',
    description: 'A bright Diwali gathering balancing puja, hospitality, and safety.',
    defaults: { eventType: 'Diwali community celebration', guestCount: 120, budget: 180000, vibe: 'Festive, colourful, and welcoming' },
    aiHints: 'Include a Lakshmi puja or prayer slot, rangoli, diya lighting, greetings, food service, games, and a photo moment as appropriate. Consider local customs, vegetarian food, timings around the puja muhurat, and accessibility for children and elders. Recommend decor, diyas, rangoli supplies, catering, sweets, sound, photography, waste collection, and safety support. Follow local firecracker rules, avoid unsafe indoor flames, provide fire extinguishers, and plan a clear cleanup window.',
    starterChecklist: [
      'Confirm date, puja timing, and community or venue permissions',
      'Set guest list and send festive invitations',
      'Book venue or confirm common-area usage',
      'Arrange Lakshmi puja items and priest if needed',
      'Plan rangoli design and buy colours or flower petals',
      'Order diyas, oil, wicks, candles, and safe holders',
      'Book catering, sweets, snacks, and beverage service',
      'Arrange lights, floral decor, torans, and photo backdrop',
      'Check local firecracker rules and communicate them to guests',
      'Arrange fire extinguishers, first-aid, and electrical safety checks',
      'Plan children activities, games, and prizes',
      'Book sound system within neighbourhood noise limits',
      'Arrange waste segregation, cleanup, and diya disposal',
      'Confirm volunteers for welcome, puja, food, and safety',
      'Complete venue walkthrough and weather backup plan'
    ],
    budgetCategories: [
      { category: 'Venue and permissions', weight: 12 }, { category: 'Food and sweets', weight: 28 }, { category: 'Decor, lights, and rangoli', weight: 22 },
      { category: 'Puja and diyas', weight: 8 }, { category: 'Sound and entertainment', weight: 8 }, { category: 'Activities and prizes', weight: 7 },
      { category: 'Safety and cleanup', weight: 5 }, { category: 'Contingency', weight: 10 }
    ]
  },
  {
    id: 'college-fest',
    name: 'College Fest',
    emoji: '🎤',
    description: 'A high-energy campus festival with permissions, sponsors, and safe operations.',
    defaults: { eventType: 'College cultural fest', guestCount: 800, budget: 600000, vibe: 'Energetic, inclusive, and well-organised' },
    aiHints: 'Build the agenda around inauguration, competitions, workshops, performances, sponsor moments, food breaks, and a closing act. Include dean or administration approval, student volunteer ownership, campus access rules, security, medical support, and sound or public-performance permits. Recommend sponsor outreach, artist management, AV and stage vendors, food stalls, registration, branding, and security categories. Guard against timetable overruns, crowd bottlenecks, power failures, unclear backstage ownership, and missing permissions.',
    starterChecklist: [
      'Get dean, administration, and campus committee approval',
      'Set fest theme, dates, venue zones, and capacity',
      'Build organising committee and assign student leads',
      'Create event budget, sponsor deck, and outreach list',
      'Apply for sound, public performance, and local permissions',
      'Book stage, sound, lighting, LED, and power backup',
      'Confirm competitions, rules, judges, and registration forms',
      'Book artists, emcee, workshop speakers, and technical riders',
      'Arrange security, crowd barriers, medical desk, and fire safety',
      'Plan volunteer shifts, badges, help desks, and backstage access',
      'Confirm food stalls, water points, waste collection, and toilets',
      'Launch publicity, registration, sponsor branding, and passes',
      'Publish run of show, maps, and emergency contacts',
      'Conduct technical rehearsal and volunteer briefing',
      'Close vendor contracts, settlement process, and post-event cleanup'
    ],
    budgetCategories: [
      { category: 'Stage, sound, and lighting', weight: 25 }, { category: 'Artists and programming', weight: 20 }, { category: 'Venue and permissions', weight: 8 },
      { category: 'Security and medical', weight: 8 }, { category: 'Marketing and branding', weight: 12 }, { category: 'Food and water', weight: 10 },
      { category: 'Volunteers and operations', weight: 7 }, { category: 'Contingency', weight: 10 }
    ]
  },
  {
    id: 'corporate-offsite',
    name: 'Corporate Offsite',
    emoji: '🏢',
    description: 'A productive team offsite with clear outcomes, travel, and downtime.',
    defaults: { eventType: 'Corporate team offsite', guestCount: 60, budget: 450000, vibe: 'Professional, collaborative, and relaxed' },
    aiHints: 'Balance business goals such as reviews, workshops, and planning with team-building, meals, and unstructured time. Account for Indian office policies, GST invoices, travel from the office, dietary needs, accessibility, and a clear owner for approvals. Recommend venue or resort, transport, AV, facilitator, meals, photography, and activity vendors. Avoid overly packed schedules, unclear outcomes, long travel without breaks, and activities that exclude people with different abilities or preferences.',
    starterChecklist: [
      'Define offsite objectives, outcomes, and leadership approvals',
      'Confirm attendee list, dietary needs, and accessibility requirements',
      'Choose city, venue, dates, and weather backup',
      'Collect quotes with GST invoices and cancellation terms',
      'Book venue rooms, meeting spaces, and meal package',
      'Arrange bus, train, flights, or local transfers',
      'Plan workshop agenda, facilitators, and presentation needs',
      'Choose inclusive team-building and leisure activities',
      'Confirm AV, Wi-Fi, microphones, screens, and power backup',
      'Share travel plan, packing list, policy reminders, and contacts',
      'Arrange welcome kits, name badges, and team materials',
      'Confirm emergency contacts, first aid, and insurance process',
      'Prepare feedback form and success metrics',
      'Run final attendee and vendor confirmation',
      'Reconcile invoices and share follow-up actions after the offsite'
    ],
    budgetCategories: [
      { category: 'Venue and rooms', weight: 30 }, { category: 'Travel and transfers', weight: 20 }, { category: 'Food and beverages', weight: 18 },
      { category: 'Activities and facilitation', weight: 12 }, { category: 'AV and meeting setup', weight: 8 }, { category: 'Kits and materials', weight: 5 },
      { category: 'Contingency', weight: 7 }
    ]
  },
  {
    id: 'baby-shower',
    name: 'Baby Shower',
    emoji: '🍼',
    description: 'A warm godh bharai or baby shower with family rituals and playful hosting.',
    defaults: { eventType: 'Indian baby shower and godh bharai', guestCount: 45, budget: 100000, vibe: 'Warm, joyful, and family-friendly' },
    aiHints: 'Include a godh bharai or baby shower ritual where the family observes it, alongside welcome, blessings, games, gifts, food, and photos. Respect the parents’ preferences, regional customs, dietary restrictions, rest needs, and any guidance about photography or gifts. Recommend home or venue decor, catering, cake or sweets, photography, games, return gifts, and comfortable seating. Avoid exhausting the guest of honour, unsafe activities, strong fragrances, and schedules without rest or easy washroom access.',
    starterChecklist: [
      'Confirm parents’ preferences, date, and cultural ritual format',
      'Set guest list and collect dietary or accessibility needs',
      'Choose home, banquet, or community venue',
      'Book caterer and plan pregnancy-friendly food options',
      'Order cake, sweets, mocktails, and snacks',
      'Plan godh bharai items, blessings, and family roles',
      'Arrange pastel or themed decor, flowers, and photo backdrop',
      'Choose inclusive games and prepare prizes',
      'Book photographer and confirm privacy preferences',
      'Order return gifts and thank-you tags',
      'Arrange comfortable seating, shade, fans, and easy washroom access',
      'Send invitations and track RSVPs',
      'Prepare gift table, cards, guest book, and activity supplies',
      'Confirm vendor arrival, setup, and cleanup windows',
      'Pack an emergency comfort kit and final day-of checklist'
    ],
    budgetCategories: [
      { category: 'Venue and seating', weight: 15 }, { category: 'Food, cake, and sweets', weight: 30 }, { category: 'Decor and flowers', weight: 20 },
      { category: 'Photography', weight: 10 }, { category: 'Games and prizes', weight: 8 }, { category: 'Return gifts', weight: 10 },
      { category: 'Contingency', weight: 7 }
    ]
  },
  {
    id: 'rwa-society-event',
    name: 'RWA Society Event',
    emoji: '🏘️',
    description: 'A practical residential community event built around neighbours and shared spaces.',
    defaults: { eventType: 'RWA society community event', guestCount: 150, budget: 120000, vibe: 'Friendly, inclusive, and community-led' },
    aiHints: 'Include committee approval, resident communication, registration or contribution collection, the main programme, food, and cleanup. Consider society by-laws, common-area access, noise timing, parking, lift and power constraints, child and elder safety, and inclusive participation. Recommend local caterers, decorators, sound vendors, security, housekeeping, volunteers, and first-aid support. Keep the plan transparent about contributions and avoid activities that create nuisance, waste, or conflicts with neighbours.',
    starterChecklist: [
      'Get RWA committee approval and confirm event purpose',
      'Set date, common-area location, and permitted timings',
      'Estimate residents attending and collect contributions if needed',
      'Share notice with residents and open RSVP registration',
      'Book caterer, snacks, water, and serving staff',
      'Arrange stage, chairs, tables, shade, and lighting',
      'Check sound limits, generator needs, and electrical safety',
      'Plan children, senior, and accessible participation areas',
      'Arrange security, first aid, parking, and entry support',
      'Recruit volunteers for welcome, programme, food, and cleanup',
      'Confirm games, cultural performances, prizes, and emcee',
      'Arrange waste segregation, housekeeping, and post-event cleanup',
      'Publish contribution details, schedule, and contact person',
      'Conduct a common-area walkthrough with the committee',
      'Reconcile collections, invoices, and resident feedback'
    ],
    budgetCategories: [
      { category: 'Food and beverages', weight: 30 }, { category: 'Stage, sound, and seating', weight: 18 }, { category: 'Decor and lighting', weight: 15 },
      { category: 'Activities and prizes', weight: 12 }, { category: 'Security and first aid', weight: 8 }, { category: 'Housekeeping and waste', weight: 7 },
      { category: 'Communications and printing', weight: 3 }, { category: 'Contingency', weight: 7 }
    ]
  }
];

export default templates;
export function findTemplate(id) {
  return templates.find((template) => template.id === id);
}
