// `value` is what the database stores for each office.
export const OFFICES = [
  { value: "OVPCASSS", short: "OVPCASSS", name: "Office of the Vice President" },
  {
    value: "Culture and the Arts, Sports Development Unit (CASDevU)",
    short: "CASDevU",
    name: "Culture and the Arts, Sports Development Unit",
  },
  {
    value: "Institutional Student Programs and Services (ISPS)",
    short: "ISPS",
    name: "Institutional Student Programs and Services",
  },
  {
    value: "Student Leadership and Development Unit (SLeDevU)",
    short: "SLeDevU",
    name: "Student Leadership and Development Unit",
  },
  {
    value: "Student Welfare and Engagement Unit (SWEU)",
    short: "SWEU",
    name: "Student Welfare and Engagement Unit",
  },
  { value: "Medical Unit", short: "Medical", name: "Medical Unit" },
  { value: "Dental Unit", short: "Dental", name: "Dental Unit" },
  { value: "Dormitory", short: "Dormitory", name: "Dormitory" },
];

const byValue = new Map(OFFICES.map((o) => [o.value, o]));

export const officeShort = (value) => byValue.get(value)?.short ?? value ?? "";
export const officeName = (value) => byValue.get(value)?.name ?? value ?? "";
