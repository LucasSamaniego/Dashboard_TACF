export type TestRecord = {
  id: string;
  year: string;
  semester: string;
  name?: string;
  saram?: string;
  gender?: string;
  age: number;
  weight: number;
  height: number;
  imc: number;
  waist: number;
  pushups: number;
  situps: number;
  runDistance: number;
  vo2max: number;
  finalGrade: number;
  concept: string;
  isMock?: boolean;
};

export const testHistory: TestRecord[] = [
  {
    id: "1",
    year: "2020",
    semester: "2-2020",
    name: "1T QOENG ELN LUCAS SAMANIEGO VICENTE",
    saram: "6858465",
    gender: "MASCULINO",
    age: 24,
    weight: 85,
    height: 176,
    imc: 27.4,
    waist: 94,
    pushups: 25,
    situps: 28,
    runDistance: 1900,
    vo2max: 31.5,
    finalGrade: 15.5,
    concept: "INSATISFATÓRIO",
    isMock: true,
  },
  {
    id: "2",
    year: "2021",
    semester: "2-2021",
    name: "1T QOENG ELN LUCAS SAMANIEGO VICENTE",
    saram: "6858465",
    gender: "MASCULINO",
    age: 25,
    weight: 83,
    height: 176,
    imc: 26.8,
    waist: 92,
    pushups: 28,
    situps: 30,
    runDistance: 2000,
    vo2max: 33.2,
    finalGrade: 18.0,
    concept: "ZONA TOLERÂNCIA",
    isMock: true,
  },
  {
    id: "3",
    year: "2022",
    semester: "2-2022",
    name: "1T QOENG ELN LUCAS SAMANIEGO VICENTE",
    saram: "6858465",
    gender: "MASCULINO",
    age: 26,
    weight: 82,
    height: 176,
    imc: 26.0,
    waist: 90,
    pushups: 31,
    situps: 33,
    runDistance: 2070,
    vo2max: 34.95,
    finalGrade: 20.1,
    concept: "SATISFATÓRIO",
    isMock: false, // Real data from PDF
  },
  {
    id: "4",
    year: "2023",
    semester: "2-2023",
    name: "1T QOENG ELN LUCAS SAMANIEGO VICENTE",
    saram: "6858465",
    gender: "MASCULINO",
    age: 27,
    weight: 80,
    height: 176,
    imc: 25.8,
    waist: 88,
    pushups: 35,
    situps: 38,
    runDistance: 2200,
    vo2max: 37.1,
    finalGrade: 23.5,
    concept: "BOM",
    isMock: true,
  },
  {
    id: "5",
    year: "2024",
    semester: "2-2024",
    name: "1T QOENG ELN LUCAS SAMANIEGO VICENTE",
    saram: "6858465",
    gender: "MASCULINO",
    age: 28,
    weight: 78,
    height: 176,
    imc: 25.2,
    waist: 85,
    pushups: 40,
    situps: 42,
    runDistance: 2450,
    vo2max: 40.5,
    finalGrade: 26.8,
    concept: "MUITO BOM",
    isMock: true,
  }
];
