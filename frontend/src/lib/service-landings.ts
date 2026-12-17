import { serviceCatalog } from './brand';

export type ServiceLanding = {
  slug: string;
  name: string;
  shortDescription: string;
  audience: string;
  process: string;
  title: string;
  metaDescription: string;
  h1: string;
  intro: string;
  paragraphs: string[];
  sections: { heading: string; body: string }[];
  pricingNote: string;
  faqs: { question: string; answer: string }[];
  whatsappMessage: string;
  keywords?: string[];
  offerings?: { title: string; description: string }[];
  audiencePoints?: string[];
  steps?: { title: string; description: string }[];
  /** Separate home and business examples, shown side by side. */
  useCases?: { residential: string[]; business: string[] };
  /** Equipment and technologies the service typically involves. */
  equipment?: string[];
  /** Short list of the problems the service solves. */
  problems?: string[];
  coverage?: string;
  areaServed?: string;
  disclaimer?: string;
  serviceArea: string;
  relatedSlugs: string[];
  productLinks: { href: string; label: string }[];
};

function catalog(slug: string) {
  const s = serviceCatalog.find((item) => item.slug === slug);
  if (!s) throw new Error(`Unknown service slug: ${slug}`);
  return s;
}

function landing(
  slug: string,
  fields: Omit<ServiceLanding, 'slug' | 'name' | 'shortDescription' | 'audience' | 'process'>
): ServiceLanding {
  const s = catalog(slug);
  return {
    slug: s.slug,
    name: s.name,
    shortDescription: s.description,
    audience: s.audience,
    process: s.process,
    ...fields,
  };
}

export const serviceLandings: ServiceLanding[] = [
  landing('wifi-installations', {
    title: 'Home & Office Wi-Fi Installation Cape Town',
    metaDescription:
      'Home and office Wi-Fi installation in Cape Town and Fish Hoek. Access points, mesh and UniFi installed for full coverage, then tested room by room. Request a quote.',
    keywords: [
      'home Wi-Fi installer',
      'Wi-Fi installation Cape Town',
      'Wi-Fi installation Fish Hoek',
      'home Wi-Fi installation',
      'office Wi-Fi installation',
      'Wi-Fi coverage improvement',
      'UniFi installation Cape Town',
      'mesh Wi-Fi installation',
    ],
    h1: 'Home & Office Wi-Fi Installation in Cape Town',
    intro:
      'We fix weak and patchy Wi-Fi by placing the right access points in the right places, then test the rooms you actually use before we leave. Homes, home offices and businesses across Cape Town and the Southern Peninsula.',
    paragraphs: [],
    problems: [
      'Wi-Fi drops or slows down in bedrooms, upstairs or at the far end of the house.',
      'Video calls freeze in the home office.',
      'Range extenders were added but the connection is still unreliable.',
      'The garden, patio or cottage has no usable signal.',
      'An office or shop has too many devices for a single router.',
    ],
    sections: [
      {
        heading: 'Why one router is often not enough',
        body: 'An ISP router is usually installed where the fibre enters the building, not where people use the Wi-Fi. Thick walls, concrete slabs, double storeys and long single-storey layouts all reduce coverage. Adding properly placed access points, ideally connected by cable, gives stronger and more consistent Wi-Fi than pushing one router or chaining range extenders.',
      },
      {
        heading: 'Access points or mesh Wi-Fi?',
        body: 'Wired access points connected back to a switch give the most consistent performance and are our first choice where cable can be run. Mesh systems link wirelessly and are useful where cabling is impractical, at the cost of some speed on each wireless hop. Many homes end up with a mix: cabled access points where it is easy, and mesh to reach the rest.',
      },
      {
        heading: 'Equipment we install',
        body: 'We regularly install and configure Ubiquiti UniFi, Reyee, Ruijie, MikroTik and similar Wi-Fi systems. Equipment can come from our store, or we can check and reuse suitable access points you already own. Linking two separate buildings by radio is a point-to-point wireless installation rather than indoor Wi-Fi.',
      },
    ],
    useCases: {
      residential: [
        'Whole-home Wi-Fi for large and double-storey houses.',
        'Reliable Wi-Fi for a home office and video calls.',
        'Coverage for the garden, pool area or a cottage.',
        'Replacing range extenders with access points or mesh.',
      ],
      business: [
        'Office Wi-Fi with separate staff and guest networks.',
        'Wi-Fi for shops, restaurants and guesthouses.',
        'Multi-floor or warehouse coverage with roaming between access points.',
        'Upgrading an older Wi-Fi system to Wi-Fi 6 or Wi-Fi 7.',
      ],
    },
    equipment: [
      'Ubiquiti UniFi access points and controllers',
      'Reyee and Ruijie access points',
      'Mesh Wi-Fi systems',
      'PoE switches and injectors',
      'Cat6 cabling for access point drops',
      'Outdoor-rated access points for gardens and patios',
    ],
    steps: [
      {
        title: 'Understand the property',
        description: 'A site visit, or a floor plan and photos, shows us the walls, floors and the rooms where Wi-Fi matters.',
      },
      {
        title: 'Recommend and quote',
        description: 'We recommend how many access points you need, where they go, and whether they need new cable drops.',
      },
      {
        title: 'Install and configure',
        description: 'Access points are mounted, cabled or meshed, and configured with sensible channel and power settings.',
      },
      {
        title: 'Test and hand over',
        description: 'We check coverage in the rooms you use and hand over the Wi-Fi names, passwords and admin access.',
      },
    ],
    pricingNote:
      'The cost of a Wi-Fi installation mainly depends on the number of access points, whether new cabling is needed for each one, and whether you buy the equipment through us or already own it. A small home with mesh is a much smaller job than a double-storey house with cabled access points. Tell us your suburb, the size of the property and where the Wi-Fi is weak, and we will quote before any work starts.',
    disclaimer:
      'Your internet speed is set by your ISP package. Better Wi-Fi delivers that speed to more of the property but cannot make the internet line itself faster. Fibre installation and activation are handled by your ISP.',
    faqs: [
      {
        question: 'Do you install Wi-Fi in homes as well as offices?',
        answer:
          'Yes. A large part of our Wi-Fi work is in homes and home offices, as well as offices, shops and guesthouses.',
      },
      {
        question: 'How many access points does my house need?',
        answer:
          'It depends on the size, layout and wall construction. A compact single-storey home may need one or two, while large or double-storey homes often need three or more. We confirm the number after seeing the property or a floor plan.',
      },
      {
        question: 'Should I choose mesh or wired access points?',
        answer:
          'Wired access points are more consistent and are our first choice where cable can be run. Mesh is useful where cabling is not practical. Many installations combine both.',
      },
      {
        question: 'Do you install UniFi?',
        answer:
          'Yes. We install and configure Ubiquiti UniFi access points, as well as Reyee, Ruijie and MikroTik Wi-Fi equipment.',
      },
      {
        question: 'Can you fix Wi-Fi that is already installed?',
        answer:
          'Yes. We look for dead zones, channel congestion and settings that limit coverage, then move access points, add coverage or correct the configuration.',
      },
      {
        question: 'Do you install Wi-Fi in Fish Hoek and the Southern Peninsula?',
        answer:
          'Yes. We regularly work in Fish Hoek, Sun Valley, Noordhoek, Kommetjie, Ocean View and surrounding areas, as well as the rest of Cape Town.',
      },
    ],
    whatsappMessage: "Hi BretuneTech! I'd like a quote for a Wi-Fi installation.",
    coverage:
      'On-site Wi-Fi installation across Cape Town, with regular work in Fish Hoek, Sun Valley, Noordhoek, Kommetjie, Ocean View, Simon’s Town, Muizenberg and the Southern Suburbs. Remote configuration is available once equipment is online.',
    areaServed: 'Cape Town, Fish Hoek, Southern Peninsula, Southern Suburbs, Western Cape, South Africa',
    serviceArea:
      'On-site Wi-Fi installation across Cape Town and the Western Cape. Remote configuration is available once the equipment is reachable.',
    relatedSlugs: ['structured-cabling', 'network-installation', 'point-to-point-wireless', 'network-troubleshooting'],
    productLinks: [
      { href: '/products/category/wifi', label: 'Wi-Fi routers, mesh systems and access points' },
      { href: '/products?search=unifi', label: 'Ubiquiti UniFi access points' },
      { href: '/products?search=mesh', label: 'Mesh Wi-Fi systems' },
      { href: '/products?search=poe%20switch', label: 'PoE switches for access points' },
    ],
  }),
  landing('network-installation', {
    title: 'Home & Office Network Installation Cape Town',
    metaDescription:
      'Home and office network installation in Cape Town: routers, switches, Wi-Fi and cabling installed, configured and tested once your internet line is live. Request a quote.',
    keywords: [
      'network installation Cape Town',
      'business network installation',
      'office network installation',
      'home network installation',
      'network configuration',
      'network infrastructure installation',
    ],
    h1: 'Network Installation in Cape Town for Homes and Offices',
    intro:
      'We take your working internet connection and turn it into a complete, reliable network: router, switches, Wi-Fi and cabling installed, configured and tested together, so every room and device that needs a connection gets one.',
    paragraphs: [],
    problems: [
      'The ISP router works, but Wi-Fi does not reach the whole property.',
      'A new office needs a router, switch, Wi-Fi and network points set up from scratch.',
      'Staff, guests and cameras all share one flat network.',
      'Equipment was added over time and nobody is sure how it is configured.',
      'An outbuilding or second floor has no reliable connection.',
    ],
    sections: [
      {
        heading: 'What network installation includes',
        body: 'A network installation covers everything between your fibre or LTE connection and your devices. Depending on the site, that is a router or firewall, one or more switches, Wi-Fi access points, and any cabling needed to connect them. We configure the equipment as one system, test it, and hand over the admin details and a short description of how it is set up.',
      },
      {
        heading: 'Network installation vs structured cabling',
        body: 'Structured cabling is only the physical cable, outlets and patch panels. Network installation is the full working network. Many jobs include both. If you only need new data points or a cabinet tidied, our structured cabling service is the better fit.',
      },
      {
        heading: 'After your internet connection is active',
        body: 'We start once your internet service provider has installed and activated the line. We connect our equipment to the fibre ONT or ISP router and configure it from there. Fibre installation and activation are not part of this service.',
      },
    ],
    offerings: [
      {
        title: 'Router and firewall setup',
        description: 'Installation and configuration of routers, including MikroTik, with sensible firewall rules and, where needed, LTE or second-line failover.',
      },
      {
        title: 'Switches and PoE',
        description: 'Managed or unmanaged switches sized for your devices, including PoE for access points and IP cameras.',
      },
      {
        title: 'Wi-Fi distribution',
        description: 'Access points or mesh systems placed for coverage, with staff and guest networks separated where required.',
      },
      {
        title: 'Cabling where it is needed',
        description: 'Network points and access point drops installed as part of the job, or quoted through our structured cabling service.',
      },
      {
        title: 'Network segmentation',
        description: 'VLANs that keep guest Wi-Fi, cameras and staff devices apart on business networks.',
      },
      {
        title: 'Upgrades and clean-ups',
        description: 'Replacing or reconfiguring existing equipment, documenting what is there, and fixing settings that limit performance.',
      },
    ],
    useCases: {
      residential: [
        'Whole-home network for a large or double-storey house.',
        'Home office with a wired desk and reliable video calls.',
        'Connecting a cottage, garage or garden office.',
        'Separating smart-home and camera devices from family devices.',
      ],
      business: [
        'Network setup for a new or relocated office.',
        'Small business router, switch and Wi-Fi upgrade.',
        'Guest Wi-Fi for shops, guesthouses and waiting areas.',
        'Failover between fibre and LTE for teams that cannot go offline.',
      ],
    },
    equipment: [
      'MikroTik, Ubiquiti UniFi, Reyee and Ruijie routers and switches',
      'Wi-Fi access points and mesh systems',
      'PoE switches and injectors',
      'Network cabinets and patch panels',
      'Cat6 cabling and network points',
      'LTE routers for failover',
    ],
    steps: [
      {
        title: 'Site assessment',
        description: 'We check the internet connection, the layout of the property and which devices and rooms need connecting.',
      },
      {
        title: 'Network plan and quote',
        description: 'We recommend the equipment and cabling and quote before any work starts.',
      },
      {
        title: 'Installation and configuration',
        description: 'Equipment is installed and configured as one network, including any cabling in the scope.',
      },
      {
        title: 'Testing and handover',
        description: 'We test connectivity, Wi-Fi coverage and speed in the areas that matter and hand over admin access.',
      },
    ],
    coverage:
      'On-site across Cape Town, with regular work in Fish Hoek, Sun Valley, Ocean View, Noordhoek, Kommetjie and the Southern Suburbs. Remote configuration support is available nationwide once equipment is online.',
    areaServed:
      'Cape Town, Fish Hoek, Sun Valley, Ocean View, Noordhoek, Kommetjie, Southern Suburbs, Western Cape, South Africa',
    disclaimer:
      'Bretune Technologies does not install fibre infrastructure or activate fibre lines. These services are handled by the relevant infrastructure provider or internet service provider. Our work focuses on internal networking, cabling, Wi-Fi distribution and equipment configuration.',
    pricingNote:
      'Every network is different, so we quote after a short site assessment or a description with photos. The main cost drivers are the size of the property, the number of access points and network points, and whether you supply equipment or buy it through us. You will have a written quote before work starts.',
    faqs: [
      {
        question: 'Do you install the fibre line or activate the connection?',
        answer:
          'No. Fibre infrastructure, splicing and line activation are handled by the infrastructure provider or your internet service provider. We start after that connection is installed and activated.',
      },
      {
        question: 'What is the difference between network installation and structured cabling?',
        answer:
          'Structured cabling is the physical cable and outlets. Network installation is the complete working network: router, switches, Wi-Fi and any cabling, configured and tested together.',
      },
      {
        question: 'Can you connect our network to an existing fibre ONT or ISP router?',
        answer:
          'Yes. We connect and configure routers, switches and access points so they work with an existing fibre ONT or ISP router.',
      },
      {
        question: 'Do you install home networks as well as office networks?',
        answer:
          'Yes. We install networks for homes, home offices and small to medium businesses.',
      },
      {
        question: 'Can I use equipment I already have?',
        answer:
          'Often, yes. We check whether existing routers, switches and access points are suitable and only recommend replacing what limits the network.',
      },
    ],
    whatsappMessage: "Hi BretuneTech! I'd like a quote for a network installation in Cape Town.",
    serviceArea:
      'On-site network installation across Cape Town and the Western Cape. Remote support is available nationwide.',
    relatedSlugs: ['structured-cabling', 'wifi-installations', 'mikrotik-configuration', 'point-to-point-wireless'],
    productLinks: [
      { href: '/products/category/networking', label: 'Routers, switches and network infrastructure' },
      { href: '/products?search=poe%20switch', label: 'PoE switches' },
      { href: '/brands/mikrotik', label: 'MikroTik routers and switches' },
    ],
  }),
  landing('cctv-setup', {
    title: 'CCTV & IP Camera Installation Cape Town',
    metaDescription:
      'CCTV and IP camera installation in Cape Town and Fish Hoek for homes and businesses. Camera planning, NVR setup, cabling and phone viewing. Request a quote.',
    keywords: [
      'CCTV installation Cape Town',
      'CCTV installation Fish Hoek',
      'home security camera installation',
      'IP camera installation',
      'CCTV system upgrades',
    ],
    h1: 'CCTV & IP Camera Installation in Cape Town',
    intro:
      'We plan cameras around the areas you actually need to review, such as gates, driveways, entrances, tills and yards, and set up recording you can open and export on your phone.',
    paragraphs: [],
    problems: [
      'Existing cameras give blurry or unusable footage at night.',
      'An old analogue DVR system needs upgrading to IP cameras.',
      'Footage is overwritten before anyone notices an incident.',
      'Remote viewing on the phone stopped working or was never set up.',
      'Blind spots at gates, side passages or parking areas.',
    ],
    sections: [
      {
        heading: 'Cameras, recorders and storage',
        body: 'After a walkthrough we propose camera positions and the type of camera for each view, such as turret, bullet or dome. We install the NVR, create user accounts and size the hard drive around how many days of footage you want to keep. Retention depends on camera count, resolution and disk size, which we explain in the quote.',
      },
      {
        heading: 'Cabling, PoE and remote viewing',
        body: 'IP cameras are usually cabled and powered over a single network cable using PoE. We set up phone or computer viewing and show you how to find and export a clip. We do not leave a recorder open to the internet without access controls. New camera cabling can be quoted together with structured cabling where the building needs it.',
      },
    ],
    useCases: {
      residential: [
        'Cameras covering gates, driveways and entrances.',
        'Upgrading an old DVR system to IP cameras.',
        'Phone viewing for homeowners and family members.',
      ],
      business: [
        'Shop floor, till and entrance cameras.',
        'Yard, warehouse and parking area coverage.',
        'Camera systems for offices and multi-branch businesses.',
      ],
    },
    equipment: [
      'Hikvision IP cameras (turret, bullet and dome)',
      'Network video recorders (NVRs) and surveillance hard drives',
      'PoE switches',
      'Cat6 cabling and weatherproof junction boxes',
    ],
    steps: [
      {
        title: 'Walkthrough',
        description: 'We look at what you need to see and where cameras and the recorder can be mounted and cabled.',
      },
      {
        title: 'Camera plan and quote',
        description: 'The quote lists each camera, the recorder, storage and cabling.',
      },
      {
        title: 'Install and configure',
        description: 'Cameras are mounted, cabled and added to the recorder with motion settings and user accounts.',
      },
      {
        title: 'Handover',
        description: 'We set up phone viewing and show you how to review and export footage.',
      },
    ],
    pricingNote:
      'A small camera-and-NVR installation is quoted as one scope. Larger sites are quoted per camera plus the cabling the building needs. The main cost drivers are the number of cameras, cable route lengths and recording storage. Share the suburb and property type when you enquire.',
    faqs: [
      {
        question: 'Can I view the cameras on my phone?',
        answer: 'Yes. We set up remote viewing and walk you through the app during handover.',
      },
      {
        question: 'How long is footage kept?',
        answer:
          'That depends on how many cameras you record, the resolution and the disk installed. We state the expected retention in the quote instead of guessing a number of days up front.',
      },
      {
        question: 'Can you upgrade my old CCTV system?',
        answer:
          'Yes. We can replace an older DVR system with IP cameras and an NVR, reusing cable routes where they are suitable.',
      },
      {
        question: 'Which CCTV brands do you install?',
        answer:
          'Our catalogue focus is Hikvision cameras, NVRs and related accessories. We confirm the exact models in the quote.',
      },
      {
        question: 'Do you install CCTV in Fish Hoek and the Southern Peninsula?',
        answer:
          'Yes. We install CCTV in Fish Hoek, Sun Valley, Noordhoek, Kommetjie and the rest of Cape Town.',
      },
    ],
    whatsappMessage: "Hi BretuneTech! I'd like a quote for a CCTV installation.",
    coverage:
      'On-site CCTV installation across Cape Town, with regular work in Fish Hoek, the Southern Peninsula and the Southern Suburbs.',
    areaServed: 'Cape Town, Fish Hoek, Southern Peninsula, Southern Suburbs, Western Cape, South Africa',
    serviceArea: 'On-site CCTV installation across Cape Town and the Western Cape.',
    relatedSlugs: ['structured-cabling', 'network-installation', 'wifi-installations', 'network-troubleshooting'],
    productLinks: [
      { href: '/products/category/cctv-security', label: 'CCTV cameras, NVRs and security hardware' },
      { href: '/brands/hikvision', label: 'Hikvision cameras and recorders' },
      { href: '/products?search=poe%20switch', label: 'PoE switches for IP cameras' },
    ],
  }),
  landing('mikrotik-configuration', {
    title: 'MikroTik Configuration Cape Town',
    metaDescription:
      'MikroTik RouterOS configuration in Cape Town and remotely across South Africa. VLANs, VPNs, firewalls, and dual-WAN failover, with a config backup when we finish.',
    h1: 'MikroTik Configuration in Cape Town',
    intro:
      'We build and repair RouterOS configurations for businesses that need routing, segmentation, VPN access, or a second WAN that takes over when fibre drops.',
    paragraphs: [],
    sections: [
      {
        heading: 'Typical MikroTik work',
        body: 'Common tasks include edge routers, VLANs that separate staff and guest traffic, firewall rules, WireGuard or IPsec VPN, traffic queues, and dual-WAN failover between fibre and LTE. We export a backup and leave short notes on what changed.',
      },
      {
        heading: 'On-site in Cape Town, remote elsewhere',
        body: 'Cape Town sites can be configured in person. If the router is already reachable, the same work can be done remotely anywhere in South Africa. We agree the change window before we touch a live network.',
      },
      {
        heading: 'Hardware',
        body: 'We configure MikroTik routers and related networking gear from our catalogue, and we also work on MikroTik hardware you already have. If a device should be upgraded before we start, we say so in the quote.',
      },
    ],
    pricingNote:
      'Straightforward remote configuration is quoted once the requirements are clear. Multi-WAN and multi-site VPN work is scoped after a short discovery call.',
    faqs: [
      {
        question: 'Can you fix a MikroTik configured by someone else?',
        answer:
          'Yes. We export the current configuration, point out rules that are risky or unclear, and change it only after you approve the plan.',
      },
      {
        question: 'Do you support current RouterOS releases?',
        answer:
          'Yes. We work on current RouterOS 7 releases and we flag a device that should be upgraded before configuration starts.',
      },
    ],
    whatsappMessage: "Hi BretuneTech! I'd like a quote for MikroTik configuration.",
    serviceArea:
      'On-site MikroTik work in Cape Town and the Western Cape. Remote configuration is available across South Africa when the router is reachable.',
    relatedSlugs: ['wifi-installations', 'network-troubleshooting', 'point-to-point-wireless', 'network-installation'],
    productLinks: [{ href: '/products/category/networking', label: 'MikroTik routers, switches and networking gear' }],
  }),
  landing('remote-support', {
    title: 'Remote Network Support South Africa',
    metaDescription:
      'Remote network support for South African businesses. Outages, Wi-Fi controllers, and router faults handled securely when a Cape Town site visit is not required.',
    h1: 'Remote Network Support for South African Businesses',
    intro:
      'When the fault can be reached over the network, we connect securely, stabilise it, and send you a short note of what changed.',
    paragraphs: [],
    sections: [
      {
        heading: 'What remote support covers',
        body: 'Remote sessions cover ISP-outage triage, Wi-Fi controller issues, MikroTik and firewall misconfiguration, VPN failures, and changes that stopped working after a recent edit. If the fault needs someone on site, we say so early. Cape Town visits are booked as network support.',
      },
      {
        heading: 'How access works',
        body: 'We use an approved remote tool, confirm the scope before changing production equipment, and close the session when the work is done. We do not ask for unrelated passwords in chat.',
      },
    ],
    pricingNote:
      'Remote incidents are quoted as a session after a short intake. Ongoing arrangements are discussed separately if you want a named contact for repeat issues.',
    faqs: [
      {
        question: 'How soon can a remote session start?',
        answer:
          'Many sessions start the same business day when someone on site can grant access. Call or WhatsApp if the site is fully offline.',
      },
      {
        question: 'When do you need to visit instead?',
        answer:
          'Failed cabling, dead hardware, wireless alignment, and anything we cannot see remotely needs an on-site visit. In Cape Town that is booked as network support or the relevant installation.',
      },
    ],
    whatsappMessage: 'Hi BretuneTech! I need remote network support.',
    serviceArea:
      'Remote support is available across South Africa. On-site follow-up is available in Cape Town and the Western Cape.',
    relatedSlugs: ['network-troubleshooting', 'mikrotik-configuration', 'wifi-installations'],
    productLinks: [{ href: '/products/category/networking', label: 'Networking equipment' }],
  }),
  landing('network-troubleshooting', {
    title: 'Network Support Cape Town',
    metaDescription:
      'Network support in Cape Town for slow links, packet loss, DNS faults, and unstable Wi-Fi. We measure the problem on site and quote the repair before extra work starts.',
    h1: 'Network Support in Cape Town',
    intro:
      'If the network is slow, dropping, or only works after a reboot, we measure the path on site and fix the layer that is actually failing.',
    paragraphs: [],
    sections: [
      {
        heading: 'Faults we investigate',
        body: 'On-site support covers packet loss, high latency, DNS and DHCP problems, flaky switches, bad PoE, duplex mismatches, and Wi-Fi that is congested or misconfigured. We baseline the link first so the repair is based on a measurement, not a random reboot.',
      },
      {
        heading: 'What happens during a visit',
        body: 'We agree the symptoms and the rooms affected, then test WAN, LAN, and wireless separately. Typical outcomes include replacing a failed injector or cable, correcting DNS, separating guest traffic, or documenting an ISP fault you can escalate. If the router can be reached without a visit, remote network support may be the faster option.',
      },
      {
        heading: 'Cape Town service area',
        body: 'This on-site service covers the Cape Town metro and the wider Western Cape. Include your suburb, what failed, and when it started so we can schedule the visit.',
      },
    ],
    pricingNote:
      'Diagnostic visits are quoted before we travel. Further repair work is only added after we agree it with you.',
    faqs: [
      {
        question: 'Should I reboot everything before you arrive?',
        answer:
          'Only if the site is fully offline. If the fault comes and goes, leave it in place so we can see it.',
      },
      {
        question: 'Can you work with our existing ISP?',
        answer:
          'Yes. When the measurements point at the WAN, we document them so you can escalate to the provider, and we can join a call if that helps.',
      },
      {
        question: 'Is this the same as remote support?',
        answer:
          'No. This page is an on-site Cape Town visit. Remote support is for faults we can reach without travelling.',
      },
    ],
    whatsappMessage: 'Hi BretuneTech! I need network support in Cape Town.',
    serviceArea: 'On-site network support across Cape Town and the Western Cape.',
    relatedSlugs: ['remote-support', 'wifi-installations', 'mikrotik-configuration', 'structured-cabling'],
    productLinks: [{ href: '/products/category/networking', label: 'Switches, routers and networking equipment' }],
  }),
  landing('structured-cabling', {
    title: 'Structured Cabling & Network Cabling Cape Town',
    metaDescription:
      'Professional Cat6 network cabling, Ethernet points, patch panels and office network installations in Cape Town. Request a quote from BretuneTech.',
    keywords: [
      'structured cabling Cape Town',
      'network cabling Cape Town',
      'Cat6 installation Cape Town',
      'Ethernet cable installation',
      'office network cabling',
      'data point installation',
      'network cabinet installation',
      'Krone patch panel installation',
    ],
    h1: 'Structured Cabling & Network Cabling in Cape Town',
    intro:
      'We install Cat6 network cabling that runs from each desk, access point or camera back to a labelled patch panel, so every device has a permanent, tested Ethernet point instead of loose patch leads.',
    paragraphs: [],
    problems: [
      'Wi-Fi is being used for desks, TVs or PCs that would be faster and more stable on a cable.',
      'Long patch leads run across floors, under doors or along skirting.',
      'Nobody knows which wall point connects to which switch port.',
      'New access points or cameras need power and data where there is no outlet yet.',
      'An office move or refit needs new data points before staff arrive.',
    ],
    sections: [
      {
        heading: 'What is structured cabling?',
        body: 'Structured cabling is the permanent copper network inside a building: cable runs in walls, ceilings or trunking that end on wall boxes at one side and a patch panel (keystone or Krone LSA) at the other. Switches, routers and access points then plug into that cabling. Because every run is labelled and terminated the same way, moving a desk or adding a device becomes a patch-lead change rather than a new cable pull.',
      },
      {
        heading: 'Structured cabling vs network installation',
        body: 'This page covers the physical cabling only: routes, cable, outlets, patch panels and cabinets. If you also need routers, switches and Wi-Fi configured on top of that cabling, see our network installation service, which can include cabling as one part of a complete working network. Fibre lines from your ISP are installed and activated by the infrastructure provider, not by BretuneTech.',
      },
      {
        heading: 'Cat6 and Cat6a cabling',
        body: 'Most homes and offices we cable use Cat6, which comfortably supports gigabit Ethernet and PoE for access points and IP cameras. Cat6a is worth considering where you want 10 Gb/s runs closer to the full channel length or where cable bundles are large. We recommend the category in the quote based on the run lengths and the equipment the points will serve.',
      },
    ],
    offerings: [
      {
        title: 'Data point (Ethernet point) installation',
        description: 'New network points for desks, TVs, PCs, printers and point-of-sale, terminated on wall boxes or floor boxes.',
      },
      {
        title: 'Access point and camera drops',
        description: 'Ceiling and wall runs for Wi-Fi access points and IP cameras, ready for PoE from a switch.',
      },
      {
        title: 'Patch panels and network cabinets',
        description: 'Wall-mount cabinets, patch panels and cable management so the switch, router and cabling sit in one tidy place.',
      },
      {
        title: 'Testing, labelling and port map',
        description: 'Each run we install is tested and labelled at both ends, and you receive a simple list of which point goes to which port.',
      },
      {
        title: 'Garden office and outbuilding links',
        description: 'Ethernet runs to garden offices, cottages and outbuildings where a cable route is practical. Where it is not, a point-to-point wireless link may be the better option.',
      },
    ],
    useCases: {
      residential: [
        'Wired points for a home office, TV or gaming console.',
        'Ceiling drops for Wi-Fi access points in a multi-room or double-storey house.',
        'Cabling to a garden office or cottage.',
        'Camera cabling for a home CCTV upgrade.',
      ],
      business: [
        'Desk points and a patch panel for a small or medium office.',
        'Cabling for an office move, refit or expansion.',
        'Till, printer and camera points for shops and showrooms.',
        'Cabinet clean-up and re-patching of an existing installation.',
      ],
    },
    equipment: [
      'Cat6 or Cat6a UTP cable',
      'RJ45 keystone jacks and wall or floor boxes',
      'Krone (LSA) patch panels and connectors',
      'Patch panels and patch leads',
      'Wall-mount network cabinets and cable management',
      'PoE switches for access points and cameras',
      'Trunking or conduit where cable cannot be concealed',
    ],
    steps: [
      {
        title: 'Site visit or photos',
        description: 'We look at where the points must go, the ceiling and wall routes, and where the cabinet or router sits.',
      },
      {
        title: 'Written quote',
        description: 'The quote lists the number of points, cable category, cabinet or patch panel, and any trunking.',
      },
      {
        title: 'Install and terminate',
        description: 'Cable is routed, terminated at both ends and dressed into the patch panel or cabinet.',
      },
      {
        title: 'Test, label and hand over',
        description: 'We test each run we installed, label both ends and hand over the port list.',
      },
    ],
    pricingNote:
      'Cabling is priced per job, not from a fixed list, because the cost mainly depends on the number of points, the length and difficulty of each route (open ceiling, concrete, double storey), and whether a cabinet and patch panel are needed. Send photos and the number of points you need and we will quote before any cable is pulled.',
    disclaimer:
      'BretuneTech installs copper network cabling inside the property. Fibre lines, fibre splicing and line activation are handled by the infrastructure provider or your internet service provider. We do not install electrical wiring.',
    faqs: [
      {
        question: 'What is the difference between structured cabling and network installation?',
        answer:
          'Structured cabling is the physical cable, outlets and patch panels. Network installation is the complete working network, which can include cabling plus the router, switches and Wi-Fi configured and tested.',
      },
      {
        question: 'Should I use Cat6 or Cat6a?',
        answer:
          'Cat6 suits most homes and offices and supports gigabit Ethernet and PoE. Cat6a is useful for longer 10 Gb/s runs and large cable bundles. We recommend one in the quote based on your runs and equipment.',
      },
      {
        question: 'Do you install Krone patch panels and connectors?',
        answer:
          'Yes. We install Krone (LSA) patch panels and connectors as part of our cabling work. If your project specifies a manufacturer-certified installation or extended system warranty, mention it when you enquire so we can confirm exactly what applies before quoting.',
      },
      {
        question: 'Can you add network points to an existing building?',
        answer:
          'Yes. Most of our cabling work is in occupied homes and offices. Routes depend on ceiling access and wall construction, which is why we ask for photos or a site visit before quoting.',
      },
      {
        question: 'Will the network points be labelled and tested?',
        answer:
          'Yes. We test the runs we install, label both ends and leave a port list so later changes do not depend on guessing.',
      },
      {
        question: 'Can cabling be combined with Wi-Fi or CCTV?',
        answer:
          'Yes. New access point and camera positions usually need new cable drops. We quote those points together with the installation they serve.',
      },
      {
        question: 'Do you install fibre lines?',
        answer:
          'No. Fibre infrastructure and activation are handled by the fibre network operator or your ISP. We work on the internal network after the connection is live.',
      },
    ],
    whatsappMessage: "Hi BretuneTech! I'd like a quote for network cabling / data points in Cape Town.",
    coverage:
      'On-site cabling across Cape Town, with regular work in the Southern Peninsula (Fish Hoek, Sun Valley, Noordhoek, Kommetjie, Ocean View, Simon’s Town, Muizenberg) and the Southern Suburbs.',
    areaServed: 'Cape Town, Fish Hoek, Southern Peninsula, Southern Suburbs, Western Cape, South Africa',
    serviceArea: 'On-site structured cabling across Cape Town and the Western Cape.',
    relatedSlugs: ['network-installation', 'wifi-installations', 'cctv-setup', 'point-to-point-wireless'],
    productLinks: [
      { href: '/products?search=cat6', label: 'Cat6 cable, keystones and patch leads' },
      { href: '/products?search=patch%20panel', label: 'Patch panels' },
      { href: '/products?search=cabinet', label: 'Network cabinets and racks' },
      { href: '/products?search=poe%20switch', label: 'PoE switches for access points and cameras' },
    ],
  }),
  landing('point-to-point-wireless', {
    title: 'Point-to-Point Wireless Installation Cape Town',
    metaDescription:
      'Point-to-point wireless installation in Cape Town. Line-of-sight checks, radio mounting, and link alignment for buildings that cannot share a cable.',
    h1: 'Point-to-Point Wireless Installation in Cape Town',
    intro:
      'We install a wireless bridge between two points when a cable run is impractical, after checking that the path between them is viable.',
    paragraphs: [],
    sections: [
      {
        heading: 'When a wireless link is used',
        body: 'Typical links join a main building to a gatehouse, warehouse, outbuilding, or neighbouring premises. We look at distance and line of sight before recommending radios. If trees, roofs, or other structures block the path, we say so instead of forcing a link that cannot align.',
      },
      {
        heading: 'Installation steps',
        body: 'The visit covers mounting, alignment, configuration of the bridge, and a check that traffic passes. Indoor Wi-Fi for the people inside each building is a separate Wi-Fi installation. Router and VLAN changes, including MikroTik, are quoted as configuration work when the link needs them.',
      },
      {
        heading: 'Cape Town service area',
        body: 'On-site alignment is done in Cape Town and the Western Cape. Send both site addresses, or a description of the two ends, with your enquiry.',
      },
    ],
    pricingNote:
      'The quote depends on the path, the mounting height, and whether we supply the radios. We confirm line of sight assumptions before the installation is booked.',
    faqs: [
      {
        question: 'Do you need a clear line of sight?',
        answer:
          'Yes for a reliable bridge. We check the path first. If it is blocked, we will tell you rather than install radios that cannot align.',
      },
      {
        question: 'Is this the same as office Wi-Fi?',
        answer:
          'No. Point-to-point radios link two sites. Office and home coverage uses access points and is quoted as Wi-Fi installation.',
      },
      {
        question: 'Which radios do you use?',
        answer:
          'We select from outdoor wireless and CPE products in our catalogue, including Ubiquiti and MikroTik where they fit the distance. The exact model is named in the quote.',
      },
    ],
    whatsappMessage: "Hi BretuneTech! I'd like a quote for a point-to-point wireless link in Cape Town.",
    serviceArea: 'On-site point-to-point installation across Cape Town and the Western Cape.',
    relatedSlugs: ['wifi-installations', 'mikrotik-configuration', 'structured-cabling'],
    productLinks: [
      { href: '/products/category/wireless-solutions', label: 'Outdoor wireless bridges and CPEs' },
      { href: '/products/category/networking', label: 'Routers and switches' },
    ],
  }),
];

export function getServiceLanding(slug: string): ServiceLanding | undefined {
  return serviceLandings.find((s) => s.slug === slug);
}

export function getAllServiceSlugs(): string[] {
  return serviceLandings.map((s) => s.slug);
}
