/**
 * Original DEMO lecture content written for UNYDE testing. It is NOT
 * official Hashemite University material. Every generated file states that.
 */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import PptxGenJS from "pptxgenjs";
import { Document, HeadingLevel, Packer, Paragraph } from "docx";

const DEMO_NOTICE = "DEMO CONTENT — written for UNYDE testing. Not official university material.";

export const managementCh1Pages = [
  {
    title: "Chapter 1 — What Is Management?",
    body: [
      "Management is the process of getting things done effectively and efficiently, with and through other people.",
      "Efficiency means doing things right: getting the most output from the least amount of input, such as time, money and materials.",
      "Effectiveness means doing the right things: completing activities so that organizational goals are attained.",
      "A good manager is both efficient and effective. An organization can be efficient but still ineffective if it pursues the wrong goals.",
    ],
  },
  {
    title: "The Four Functions of Management",
    body: [
      "Planning: defining goals, establishing strategy and developing plans to coordinate activities.",
      "Organizing: determining what needs to be done, how it will be done and who is to do it.",
      "Leading: motivating, directing and dealing with employees, and resolving conflicts.",
      "Controlling: monitoring activities to ensure they are accomplished as planned and correcting significant deviations.",
      "These four functions are often remembered with the abbreviation POLC.",
    ],
  },
  {
    title: "Managerial Roles and Levels",
    body: [
      "Henry Mintzberg grouped managerial roles into three categories: interpersonal roles (figurehead, leader, liaison), informational roles (monitor, disseminator, spokesperson) and decisional roles (entrepreneur, disturbance handler, resource allocator, negotiator).",
      "Top managers make organization-wide decisions and set plans and goals for the entire organization.",
      "Middle managers manage the work of first-line managers.",
      "First-line managers direct the day-to-day activities of non-managerial employees.",
    ],
  },
  {
    title: "Managerial Skills",
    body: [
      "Robert Katz identified three essential managerial skills.",
      "Technical skills are job-specific knowledge and techniques needed to perform work tasks. They matter most for first-line managers.",
      "Human skills are the ability to work well with other people, individually and in groups. They are equally important at all levels.",
      "Conceptual skills are the ability to think and conceptualize about abstract and complex situations. They matter most for top managers.",
    ],
  },
];

export const managementCh2Pages = [
  {
    title: "Chapter 2 — Planning",
    body: [
      "Planning involves defining the organization's goals, establishing an overall strategy for achieving those goals and developing plans to integrate and coordinate work.",
      "Formal planning reduces uncertainty, minimizes waste and redundancy, and establishes the goals or standards used in controlling.",
    ],
  },
  {
    title: "Types of Plans",
    body: [
      "Strategic plans apply to the entire organization and establish its overall goals. They usually cover three years or more.",
      "Tactical plans translate strategic plans into actions for specific departments, usually for one to three years.",
      "Operational plans encompass a particular operational area and cover short periods such as a month or a quarter.",
    ],
  },
  {
    title: "SMART Goals and SWOT Analysis",
    body: [
      "Well-written goals are SMART: Specific, Measurable, Achievable, Relevant and Time-bound.",
      "A SWOT analysis examines internal Strengths and Weaknesses and external Opportunities and Threats.",
      "Strengths and weaknesses come from inside the organization; opportunities and threats come from the external environment.",
    ],
  },
];

export const hospitalitySlides = [
  { title: "Introduction to the Hospitality Industry", lines: ["DEMO lecture slides", "Course: Introduction to Hospitality Industry"] },
  {
    title: "What Is Hospitality?",
    lines: [
      "Hospitality is the friendly and generous reception and entertainment of guests.",
      "The hospitality industry provides accommodation, food and beverage, and leisure services to people away from home.",
    ],
  },
  {
    title: "Main Sectors of Hospitality",
    lines: ["Lodging: hotels, resorts, motels and serviced apartments.", "Food and beverage: restaurants, cafés, catering and bars.", "Travel and tourism services.", "Recreation and entertainment."],
  },
  {
    title: "Hotel Departments",
    lines: [
      "The rooms division includes the front office, reservations, housekeeping and uniformed services.",
      "The food and beverage division manages restaurants, room service, banquets and kitchens.",
      "Support departments include sales and marketing, human resources, accounting, engineering and security.",
    ],
  },
  {
    title: "Key Hotel Performance Metrics",
    lines: [
      "Occupancy rate = rooms sold ÷ rooms available × 100.",
      "Average Daily Rate (ADR) = room revenue ÷ rooms sold.",
      "Revenue per Available Room (RevPAR) = room revenue ÷ rooms available.",
      "RevPAR also equals occupancy rate × ADR.",
    ],
  },
  {
    title: "The Guest Cycle",
    lines: [
      "Pre-arrival: the guest chooses the hotel and makes a reservation.",
      "Arrival: registration and room assignment at the front desk.",
      "Occupancy: services provided during the stay, guest safety and handling complaints.",
      "Departure: check-out, settling the account and creating guest history.",
    ],
  },
];

export const marketingSections = [
  {
    heading: "Unit 1 — The Marketing Mix",
    paragraphs: [
      "The marketing mix is the set of controllable tactical tools that a company blends to produce the response it wants in the target market.",
      "It is known as the 4Ps: Product (the goods and services offered), Price (the amount customers pay), Place (the activities that make the product available to customers) and Promotion (the activities that communicate the product's merits and persuade customers to buy it).",
    ],
  },
  {
    heading: "Unit 2 — Market Segmentation",
    paragraphs: [
      "Market segmentation divides a market into distinct groups of buyers with different needs, characteristics or behaviors.",
      "Common segmentation bases are geographic (nations, regions, cities), demographic (age, gender, income, education), psychographic (lifestyle, personality, social class) and behavioral (purchase occasion, benefits sought, usage rate, loyalty).",
    ],
  },
  {
    heading: "Unit 3 — Targeting and Positioning",
    paragraphs: [
      "Market targeting evaluates each segment's attractiveness and selects one or more segments to enter.",
      "Positioning arranges for a product to occupy a clear, distinctive and desirable place relative to competing products in the minds of target consumers.",
    ],
  },
];

export const accountingTxt = `# The Accounting Equation
${DEMO_NOTICE}

The basic accounting equation is: Assets = Liabilities + Owner's Equity.
Assets are resources owned by a business. Liabilities are claims of creditors against those assets. Owner's equity is the owner's claim on the assets.

# Debits and Credits
Every transaction affects at least two accounts (double-entry bookkeeping).
Increases in assets and expenses are recorded as debits. Increases in liabilities, owner's equity and revenues are recorded as credits.
Total debits must always equal total credits.
`;

function wrap(text: string, font: { widthOfTextAtSize(t: string, s: number): number }, size: number, maxWidth: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(candidate, size) > maxWidth) {
      lines.push(line);
      line = w;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

export async function makePdf(pages: { title: string; body: string[] }[]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const [i, p] of pages.entries()) {
    const page = doc.addPage([595, 842]);
    let y = 780;
    page.drawText(p.title, { x: 50, y, size: 18, font: bold, color: rgb(0.06, 0.1, 0.21) });
    y -= 36;
    for (const para of p.body) {
      for (const line of wrap(para, font, 11, 495)) {
        page.drawText(line, { x: 50, y, size: 11, font });
        y -= 16;
      }
      y -= 10;
    }
    // Drawn last so text extraction keeps the title as the first line.
    page.drawText(DEMO_NOTICE, { x: 50, y: 50, size: 8, font, color: rgb(0.6, 0.3, 0.1) });
    page.drawText(`Page ${i + 1}`, { x: 280, y: 30, size: 9, font, color: rgb(0.4, 0.4, 0.4) });
  }
  return Buffer.from(await doc.save());
}

export async function makePptx(slides: { title: string; lines: string[] }[]) {
  const pptx = new PptxGenJS();
  for (const s of slides) {
    const slide = pptx.addSlide();
    slide.addText(s.title, { x: 0.5, y: 0.3, w: 9, h: 0.8, fontSize: 26, bold: true, color: "101B36" });
    slide.addText(
      s.lines.map((l) => ({ text: l, options: { bullet: true, breakLine: true } })),
      { x: 0.5, y: 1.3, w: 9, h: 3.8, fontSize: 16, color: "172033" },
    );
    slide.addText(DEMO_NOTICE, { x: 0.5, y: 5.1, w: 9, h: 0.3, fontSize: 9, color: "A86F0C" });
  }
  return Buffer.from((await pptx.write({ outputType: "nodebuffer" })) as ArrayBuffer);
}

export async function makeDocx(sections: { heading: string; paragraphs: string[] }[]) {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: DEMO_NOTICE }),
          ...sections.flatMap((s) => [
            new Paragraph({ text: s.heading, heading: HeadingLevel.HEADING_1 }),
            ...s.paragraphs.map((p) => new Paragraph({ text: p })),
          ]),
        ],
      },
    ],
  });
  return Buffer.from(await Packer.toBuffer(doc));
}
