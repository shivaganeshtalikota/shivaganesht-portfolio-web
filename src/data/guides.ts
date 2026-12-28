/* Guides for business owners: plain answers to what people type into Google
   before they pay anyone for a website. Topics and wording come from Google's
   own suggestions and Google Trends for India (Dec 2026), not guesses.

   Text rules: short sentences, no long dashes, no invented prices or results.
   Every number needs a source and a date. My own prices are never written
   here: { data: "my-price" } reads them from /admin, where they can be off.
   Never put the phone number in a guide; it belongs to /hire only.

   Inline [label](/path) links and **bold** work in text, lists and tables.
   Change `updated` only when the words change. */

export type Block =
  | string
  | { list: string[] }
  | { steps: string[] }
  | { tip: string }
  | { table: { head: string[]; rows: string[][] } }
  | { data: "my-price" };

export type Guide = {
  slug: string;
  /** the <title>, under about 65 characters */
  title: string;
  h1: string;
  /** short name for menus and links */
  label: string;
  description: string;
  /** one or two sentences that answer the question on their own */
  answer: string;
  published: string;
  updated: string;
  sections: { h: string; blocks: Block[] }[];
  faq: [string, string][];
  /** where the facts come from, in plain words */
  sources: string;
  related: string[];
};

export const GUIDES: Guide[] = [
  {
    slug: "website-cost-in-hyderabad",
    title: "Website Cost in Hyderabad: 2026 Prices Compared",
    h1: "How much does a website cost in Hyderabad?",
    label: "Website cost in Hyderabad",
    description:
      "What Hyderabad web companies publicly charge in 2026 for a one-page site, a business website and an online store, plus what a website costs every year after that.",
    answer:
      "In December 2026, six Hyderabad web companies publicly listed prices from about ₹2,500 to ₹1,50,000 for a small business website, and from about ₹25,000 for an online store. Domain and hosting are a separate yearly cost.",
    published: "2026-12-28",
    updated: "2026-12-28",
    sections: [
      {
        h: "What companies in Hyderabad charge",
        blocks: [
          "These are the lowest and highest prices found on the public pages of six companies that sell websites in Hyderabad, on 28 December 2026. Not every company lists every type, and each one includes different things, so treat this as a range, not a quote.",
          {
            table: {
              head: ["What you're buying", "Lowest listed", "Highest listed"],
              rows: [
                ["One-page or starter site", "₹750 a year", "₹25,000"],
                ["Small business website", "₹2,499", "₹1,50,000"],
                ["Fully custom business website", "₹80,000", "₹2,50,000"],
                ["Online store with payments", "₹24,999", "₹3,00,000 and up"],
                ["Web app or customer portal", "₹15,000", "₹10,00,000 and up"],
              ],
            },
          },
          "The company names are left out because prices change often. If a price matters to you, check it on the day.",
        ],
      },
      {
        h: "Why one website costs ten times another",
        blocks: [
          {
            list: [
              "**A ready template or a design made for you.** Filling your name into a template takes hours. Designing around your business takes days.",
              "**How many pages.** A page with real information about one service takes work. A page with two lines and a stock photo doesn't.",
              "**Who writes the words and takes the photos.** Some quotes expect you to send everything. Others include it.",
              "**What it has to do.** Showing information is simple. Bookings, payments, logins and an admin panel are software.",
              "**Languages.** A site in English and Telugu is close to double the writing.",
              "**What happens after launch.** Fixes, changes and help may be included, charged each time, or not offered at all.",
            ],
          },
        ],
      },
      {
        h: "What a website costs every year",
        blocks: [
          "Building the site is a one-time cost. Keeping it online is a yearly one. This is what to expect in India, from public price pages on 28 December 2026:",
          {
            table: {
              head: ["Yearly cost", "Typical price"],
              rows: [
                [".in domain", "₹899 a year at Hostinger, with first-year offers from ₹1"],
                [".com domain", "₹1,499 a year at Hostinger, with first-year offers from ₹1"],
                ["Basic shared hosting", "₹69 a month if you pay for four years, then ₹289 a month"],
                ["Google Business Profile", "Free"],
                ["Card and UPI payments", "2% plus GST on each payment, at Razorpay's standard rate"],
              ],
            },
          },
          {
            tip: "Look at the renewal price, not the first-year price. A ₹1 domain is a normal-priced domain from the second year.",
          },
        ],
      },
      {
        h: "What I charge",
        blocks: [
          { data: "my-price" },
          "A one-page site can be live within 24 hours of getting your content. A full website usually takes one to two weeks. The domain, hosting, code and logins are in your name.",
        ],
      },
      {
        h: "How to compare two quotes",
        blocks: [
          "Ask both people the same questions, in writing:",
          {
            list: [
              "How many pages, and who writes them?",
              "Is the domain included, and in whose name?",
              "What do I pay in the second year?",
              "What does a small change cost after launch?",
              "Can I move the site to someone else later?",
            ],
          },
          "The cheapest quote with no answer to these often costs more by the second year. Here are [ten questions to ask before you pay](/guides/how-to-choose-a-website-developer).",
        ],
      },
    ],
    faq: [
      [
        "How much does a website cost for a small business in India?",
        "In Hyderabad, the public prices of six web companies in December 2026 ran from about ₹2,500 to ₹1,50,000 for a small business website. The gap comes from the number of pages, template or custom design, and who writes the content.",
      ],
      [
        "How much does a website cost per year?",
        "You pay for the domain and the hosting. In December 2026 Hostinger listed a .in domain at ₹899 a year and a .com at ₹1,499 a year, and basic hosting renewed at ₹289 a month. Changes and support can cost extra, so ask before you start.",
      ],
      [
        "How much does an online store cost?",
        "Hyderabad companies listed online stores from about ₹25,000 to more than ₹3,00,000 in December 2026. Payment companies also take a fee on each sale. Razorpay's standard rate is 2% plus GST.",
      ],
      [
        "Can I get a website for free?",
        "Yes. A Google Business Profile is free, and some website builders have free plans that usually show their own name in your web address. That is a fair way to start. A paid site makes sense when you want your own domain and pages that answer your customers' questions.",
      ],
    ],
    sources:
      "Prices were read on 28 December 2026 from the public pages of six web companies in Hyderabad, Hostinger India and Razorpay.",
    related: ["how-to-choose-a-website-developer", "what-a-business-website-should-include"],
  },

  {
    slug: "add-your-shop-on-google-maps",
    title: "How to Add Your Shop on Google Maps for Free",
    h1: "How to add your shop on Google Maps",
    label: "Add your shop on Google Maps",
    description:
      "Add your shop or business to Google Maps and Search for free: the steps, how verification works, why it may not show up, and how to get reviews the right way.",
    answer:
      "Go to business.google.com/add, enter your shop's name, category, address and phone number, then verify that it's yours. It's free. Google says a new or newly verified profile can take up to 30 days to show up consistently.",
    published: "2026-12-28",
    updated: "2026-12-28",
    sections: [
      {
        h: "Add your shop, step by step",
        blocks: [
          {
            steps: [
              "**Search for your shop on Google Maps first.** If it's already there, open it and claim it. Don't make a second one. Google allows one profile per business.",
              "**Go to business.google.com/add** and sign in with a Google account you'll always have. Use the owner's account, not a developer's or a staff member's.",
              "**Type the real name of your shop**, exactly as it is on your board. Adding extra words like \"best\" or your area to the name is against Google's rules.",
              "**Pick the main category** that says what you are, such as \"Mobile phone repair shop\" or \"Dental clinic\". This matters more than people think.",
              "**Add your address, phone number and opening hours.** If you go to customers and they never come to you, leave the address out and set the areas you serve. You can add up to 20.",
              "**Verify it.** Until you do, customers may not see your shop at all.",
            ],
          },
        ],
      },
      {
        h: "How verification works",
        blocks: [
          "Google decides which methods you can use. It may offer a video, a phone call or text, an email or something else, and it may ask for more than one. If video is offered, Google recommends choosing it.",
          "For the video, show things that prove the shop is real and that you run it:",
          {
            list: [
              "The street outside, with nearby shops or a street sign",
              "Your name board, stock, tools or equipment",
              "Something only the owner or staff can do, like opening the shutter or using the billing counter",
            ],
          },
          { tip: "Record it live from your phone in one take, at least 30 seconds, with no cuts. Google doesn't accept older clips, and asks you not to show bank details, ID numbers or other people's faces." },
        ],
      },
      {
        h: "Your business is not showing on Google Maps?",
        blocks: [
          "Check these in order:",
          {
            list: [
              "**It isn't verified yet.** This is the first thing to check. Open your profile and look for \"Get verified\".",
              "**It's new.** Google says it can take up to 30 days after verification.",
              "**You're searching for a general word from far away.** Google ranks local results mainly on how well you match, how near you are and how well known you are. Search your exact shop name first.",
              "**Two profiles exist for the same shop.** Keep one.",
              "**Details don't match.** Use the same name, address and phone number on your website, your bills and every listing.",
            ],
          },
          "Nobody can sell you a better place on the map. Google says there's no way to request or pay for a better local ranking.",
        ],
      },
      {
        h: "Get reviews the right way",
        blocks: [
          "Google lets you make a review link and a QR code from your profile. Print the code near the billing counter and send the link on WhatsApp after the job is done.",
          "Don't offer a discount or a gift for a review. Google counts that as fake and misleading, and bans it. Reply to every review, including the bad ones.",
        ],
      },
      {
        h: "Do you still need a website?",
        blocks: [
          "The profile gets you on the map. A website answers what the profile can't: your prices, your work, your terms, and what makes you different. Google also lets you link your website from the profile, so each one helps people reach the other. [Here's how to decide if you need one](/guides/do-i-need-a-website-for-my-business).",
          "If you'd rather have someone set both up, [I do that for businesses in Hyderabad](/hire). The profile stays in your own Google account.",
        ],
      },
    ],
    faq: [
      [
        "Is it free to add my shop on Google Maps?",
        "Yes. Creating and verifying a Google Business Profile is free. If someone calls and asks for money to list or verify your shop with Google, be careful, because Google doesn't charge for it.",
      ],
      [
        "How long does it take for my shop to show on Google Maps?",
        "Google says it can take up to 30 days for a new or recently verified profile to show up consistently in search results.",
      ],
      [
        "Can I add my business if I work from home?",
        "Yes, if you meet customers in person, for example by visiting them. Leave your home address out and set the areas you serve instead. A business that only works online doesn't qualify.",
      ],
      [
        "Can I pay Google to rank higher on the map?",
        "No. Google says there's no way to request or pay for a better local ranking. You can buy ads, and those are marked as ads.",
      ],
    ],
    sources: "The rules here come from Google's own Business Profile Help pages, read on 28 December 2026.",
    related: ["do-i-need-a-website-for-my-business", "what-a-business-website-should-include"],
  },

  {
    slug: "how-to-choose-a-website-developer",
    title: "How to Choose a Website Developer: 10 Questions to Ask",
    h1: "10 questions to ask a website developer before you pay",
    label: "Questions to ask a developer",
    description:
      "How to choose a website developer or designer for your business: ten questions to ask before you pay the advance, what a good answer sounds like, and warning signs.",
    answer:
      "Ask to see live websites they built, get the price and what it includes in writing, and make sure the domain and hosting are in your name. If they won't do those three, choose someone else.",
    published: "2026-12-28",
    updated: "2026-12-28",
    sections: [
      {
        h: "The ten questions",
        blocks: [
          {
            steps: [
              "**Can I open three websites you built, on my phone?** Look for real addresses, not screenshots. Check that they load fast and that the buttons work.",
              "**Who will actually do the work?** The person on the call may not be the person building it.",
              "**What exactly is included in this price?** Pages, writing, photos, WhatsApp button, forms, Google setup. Get it in writing.",
              "**Whose name will the domain be in?** It must be yours. This is the one people regret most.",
              "**Who holds the hosting and the logins?** You should have your own login from the first day.",
              "**What do I pay every year after this?** Ask for the amount, not \"very little\".",
              "**When will I see something?** A good answer is a live link in the first week, not a big reveal at the end.",
              "**How is payment split?** Part to start and the rest as work is finished is fair to both sides.",
              "**What happens if something breaks after launch?** Ask how long free fixes last and what a change costs later.",
              "**What will you set up for Google?** Page titles, a sitemap, Search Console and your Google Business Profile are the basics.",
            ],
          },
        ],
      },
      {
        h: "Warning signs",
        blocks: [
          {
            list: [
              "**\"We guarantee number one on Google.\"** Google itself says no one can guarantee a first place ranking.",
              "**The domain is in their name.** If you stop working together, your web address goes with them.",
              "**The full amount before any work.**",
              "**No live sites to show**, only designs.",
              "**The price comes without a single question about your business.**",
            ],
          },
        ],
      },
      {
        h: "Freelancer or agency?",
        blocks: [
          "A freelancer usually costs less, and you talk to the person doing the work. If they're busy or unwell, you wait. An agency has more people, which helps on large projects, and you often deal with an account manager.",
          "For a shop, clinic, builder or coaching centre with a normal website, one good person is enough. For a large store with many staff involved, a team makes sense.",
        ],
      },
      {
        h: "How I answer them",
        blocks: [
          "It's only fair that I answer my own questions:",
          {
            list: [
              "**Live sites:** [phonerevive.in](https://www.phonerevive.in), [viplconstructions.com](https://www.viplconstructions.com) and [others you can open now](/projects).",
              "**Who does the work:** me, from the first call to launch.",
              "**Price:** a written, itemised quote within 24 hours, before you pay anything.",
              "**Ownership:** the domain, hosting, code and logins are in your name.",
              "**Progress:** a live preview link from week one.",
              "**Payment:** in parts, as the work is done and you've seen it.",
              "**After launch:** 30 days of free fixes, then help when you need a change.",
              "**Ranking:** I set up everything Google reads. I don't promise a position, because nobody honestly can.",
            ],
          },
          "If that sounds right, [ask me for a free quote](/hire).",
        ],
      },
    ],
    faq: [
      [
        "What should I ask a website developer before hiring?",
        "Ask for live websites they built, a written list of what the price includes, whose name the domain will be in, the yearly cost, how payment is split, and what happens if something breaks after launch.",
      ],
      [
        "How much advance should I pay a website developer?",
        "There's no fixed rule. Pay part to start and the rest as you see finished work. Avoid paying the full amount before anything is built.",
      ],
      [
        "Is a freelancer or an agency better for a small business website?",
        "For a normal business website, a freelancer usually costs less and you talk to the person building it. For a large project that needs several people at once, an agency fits better.",
      ],
    ],
    sources:
      "This comes from building websites for businesses in Hyderabad. The line on guaranteed rankings is from Google's own advice on hiring an SEO, read on 28 December 2026.",
    related: ["website-cost-in-hyderabad", "what-a-business-website-should-include"],
  },

  {
    slug: "do-i-need-a-website-for-my-business",
    title: "Do I Need a Website for My Business, or Is Instagram Enough?",
    h1: "Do you need a website, or is Instagram enough?",
    label: "Website or Instagram?",
    description:
      "An honest answer for shops and small businesses in India: when Instagram and a free Google Business Profile are enough, and when a website starts to pay for itself.",
    answer:
      "If customers already find you through Instagram and you can handle every enquiry, you may not need a website yet. You need one when people search Google for what you sell, or keep asking you the same questions.",
    published: "2026-12-28",
    updated: "2026-12-28",
    sections: [
      {
        h: "When you don't need one yet",
        blocks: [
          {
            list: [
              "You're just starting and still deciding what to sell.",
              "All your work comes from people you know, and you have enough of it.",
              "You don't have a free [Google Business Profile](/guides/add-your-shop-on-google-maps) yet. Do that first. It costs nothing.",
            ],
          },
          "I build websites for a living, and I'd still tell you to wait in these cases.",
        ],
      },
      {
        h: "When a website starts to help",
        blocks: [
          {
            list: [
              "**People search for what you do.** Someone with a broken phone or a leaking roof searches Google. They don't scroll Instagram hoping to see you.",
              "**You answer the same questions every day.** Prices, areas, timings, how it works. A page can answer them at midnight.",
              "**People check you before they pay.** The bigger the amount, the more they check. A builder or a clinic needs this more than a tea stall.",
              "**You want to run ads.** An ad works better when it opens a page about exactly what it promised.",
              "**You want something you own.** An account can be locked or hacked. A domain in your name stays yours for as long as you renew it.",
            ],
          },
        ],
      },
      {
        h: "What each one is good at",
        blocks: [
          {
            table: {
              head: ["", "Instagram", "Google profile", "Website"],
              rows: [
                ["Cost", "Free", "Free", "Paid"],
                ["People find you by", "Scrolling and sharing", "Searching near them", "Searching, ads, your links"],
                ["Best for", "Showing new work", "Directions, calls, reviews", "Prices, details, bookings"],
                ["You control it", "Partly", "Partly", "Fully"],
              ],
            },
          },
          "They work best together. The Google profile gets you found, Instagram shows you're active, and the website closes the sale.",
        ],
      },
      {
        h: "A real example",
        blocks: [
          "[Phone Revive](https://www.phonerevive.in) is a phone repair shop in Secunderabad. People search for their phone model, see the repair price and book a repair or a callback. A photo post can't do that for hundreds of phone models. A website can.",
        ],
      },
      {
        h: "Start small",
        blocks: [
          "You don't need ten pages. One page with what you do, where you are, a few real photos and a WhatsApp button is a proper start. You can add pages when customers keep asking about something. See [what a business website should include](/guides/what-a-business-website-should-include) and [what it costs](/guides/website-cost-in-hyderabad).",
        ],
      },
    ],
    faq: [
      [
        "Is a website necessary if I have an Instagram page?",
        "Not always. Instagram works if your customers find you there. A website helps when people search Google for what you sell, want to see prices, or check you before paying.",
      ],
      [
        "Is a Google Business Profile enough without a website?",
        "For many small shops it's a good start, and it's free. It shows your location, hours, phone number and reviews. It has limited room for prices, services and details, which is what a website is for.",
      ],
      [
        "Is a one-page website enough for a small business?",
        "Often, yes. One page that says what you do, where, what it costs and how to reach you beats a bigger site with empty pages.",
      ],
    ],
    sources: "This is my own advice from building websites for businesses in Hyderabad.",
    related: ["add-your-shop-on-google-maps", "website-cost-in-hyderabad"],
  },

  {
    slug: "what-a-business-website-should-include",
    title: "What Should a Business Website Include? Checklist",
    h1: "What a small business website should include",
    label: "What a website should include",
    description:
      "A checklist for a small business website: what to put on the first screen, which pages you need, and what matters most for shops, clinics, builders, coaching centres and more.",
    answer:
      "What you do, where you do it, what it costs or how pricing works, proof that you've done it before, and a way to contact you on every screen. Everything else is extra.",
    published: "2026-12-28",
    updated: "2026-12-28",
    sections: [
      {
        h: "The first screen",
        blocks: [
          "Most people will open your site on a phone and decide in a few seconds. Without scrolling, they should see:",
          {
            list: [
              "What you do, in plain words. \"Dental clinic in Kukatpally\" beats \"Smiles that inspire\".",
              "Your area or city",
              "One clear button: WhatsApp, call, book or get a quote",
            ],
          },
        ],
      },
      {
        h: "What every business website needs",
        blocks: [
          {
            list: [
              "**Services or products**, each explained in a few honest lines",
              "**Prices**, or how the price is worked out if it changes per job",
              "**Real photos** of your shop, team or work. A slightly plain real photo beats a perfect stock photo.",
              "**Proof:** finished work, reviews, certificates, years in business if it's true",
              "**Address, map, hours and the areas you serve**, written as text and not only inside an image",
              "**Answers** to the five questions customers ask you most",
              "**Who runs it.** A name and a face build trust quickly.",
              "**WhatsApp and call buttons** that stay within reach of the thumb",
            ],
          },
        ],
      },
      {
        h: "What matters most for your kind of business",
        blocks: [
          {
            table: {
              head: ["Business", "Put this first"],
              rows: [
                ["Shop or showroom", "What you stock, location, hours, and whether you deliver"],
                ["Repair centre", "Price by model or problem, time taken, warranty"],
                ["Clinic", "Doctor's name and qualifications, timings, how to book"],
                ["Builder or contractor", "Finished projects with photos, areas served, how to get an estimate"],
                ["Coaching centre", "Courses, batch timings, fees, results you can prove"],
                ["Salon or gym", "Price list, photos, booking on WhatsApp"],
                ["Restaurant or cloud kitchen", "Menu with prices, ordering link, delivery area"],
              ],
            },
          },
          "Two live examples: [Phone Revive](https://www.phonerevive.in) puts repair prices first, and [VIPL Constructions](https://www.viplconstructions.com) leads with its services, projects and a free quote.",
        ],
      },
      {
        h: "What Google and AI assistants need",
        blocks: [
          "Google, ChatGPT and other assistants can only repeat what they can read. So:",
          {
            list: [
              "Give each page a clear title that says what it's about and where you are.",
              "Write prices, areas and hours as text, not inside a poster image.",
              "Keep your name, address and phone number the same everywhere.",
              "Submit a sitemap in Google Search Console, which is free.",
              "Link the site from your [Google Business Profile](/guides/add-your-shop-on-google-maps).",
            ],
          },
          "This makes it possible to be found. It doesn't guarantee a position.",
        ],
      },
      {
        h: "What you can skip",
        blocks: [
          {
            list: [
              "Sliders with five banners. Few people wait for the second one.",
              "A welcome message from the director",
              "Music, pop-ups on arrival and visitor counters",
              "Empty pages marked \"coming soon\"",
            ],
          },
        ],
      },
    ],
    faq: [
      [
        "How many pages does a small business website need?",
        "One good page is enough to start. Add a page when a service or a question needs its own answer. Four to eight pages is plenty for most small businesses.",
      ],
      [
        "Should I show prices on my website?",
        "Yes, if you can. If the price changes per job, explain how it's worked out and give a starting price. People who can't find any price often leave.",
      ],
      [
        "Should my website be in Telugu or English?",
        "Use the language your customers speak to you in. In Hyderabad that's often English plus Telugu or Hindi.",
      ],
      [
        "What do I need to give the developer?",
        "Your logo if you have one, photos of your work, your services and prices, and about 20 minutes to talk about your business.",
      ],
    ],
    sources: "This checklist comes from the business websites I've built and that are live today.",
    related: ["website-cost-in-hyderabad", "how-to-choose-a-website-developer"],
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);

/** Text with the [label](/path) and **bold** marks taken out, for feeds, schema and AI files. */
export const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "");

/** What { data: "my-price" } says. Prices show only when they are switched on in /admin. */
export const myPrice = (prices: string) =>
  prices
    ? `Starting prices: ${prices}. You get a written, itemised quote within 24 hours, before you pay anything.`
    : "I quote each site on its own, because a one-page site and a booking system aren't the same job. Tell me what you need and you get a written, itemised quote within 24 hours, before you pay anything.";
