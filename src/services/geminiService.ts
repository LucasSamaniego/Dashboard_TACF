import { GoogleGenAI, Type } from "@google/genai";
import { TestRecord } from "../data/mockData";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function extractTestData(fileData: string, mimeType: string): Promise<Partial<TestRecord>> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        inlineData: {
          data: fileData,
          mimeType: mimeType,
        }
      },
      "Extraia os resultados do teste de condicionamento físico (TACF) deste documento. Retorne os dados como um objeto JSON correspondente ao esquema solicitado. Se um valor estiver faltando, tente inferi-lo ou deixe-o de fora se for impossível. Para 'year' (ano) e 'semester' (semestre), extraia do título ou data do documento (ex: 'TACF 2-2022' -> year: '2022', semester: '2-2022'). Certifique-se de extrair os números corretamente (ex: peso, altura, repetições, distância, nota final). Extraia também o nome do militar, SARAM e sexo (MASCULINO/FEMININO)."
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          year: { type: Type.STRING, description: "Ano do teste, ex: '2022'" },
          semester: { type: Type.STRING, description: "Semestre do teste, ex: '2-2022'" },
          name: { type: Type.STRING, description: "Nome completo do militar, incluindo posto/graduação se houver" },
          saram: { type: Type.STRING, description: "Número do SARAM" },
          gender: { type: Type.STRING, description: "Sexo do militar (ex: MASCULINO, FEMININO)" },
          age: { type: Type.INTEGER, description: "Idade (Age)" },
          weight: { type: Type.NUMBER, description: "Massa/Peso em kg" },
          height: { type: Type.NUMBER, description: "Estatura/Altura em cm" },
          imc: { type: Type.NUMBER, description: "Valor do IMC" },
          waist: { type: Type.NUMBER, description: "Cintura em cm" },
          pushups: { type: Type.INTEGER, description: "Número de repetições de flexão de braços" },
          situps: { type: Type.INTEGER, description: "Número de repetições de flexão de tronco (abdominal)" },
          runDistance: { type: Type.NUMBER, description: "Distância da corrida em metros (Corrida de 12 min)" },
          vo2max: { type: Type.NUMBER, description: "Valor do consumo máximo de O2 (VO2 max)" },
          finalGrade: { type: Type.NUMBER, description: "Grau Final (nota final)" },
          concept: { type: Type.STRING, description: "Conceito Global, ex: 'SATISFATÓRIO', 'BOM', 'EXCELENTE'" },
        },
        required: ["year", "semester", "age", "weight", "height", "imc", "waist", "pushups", "situps", "runDistance", "vo2max", "finalGrade", "concept"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No text returned from Gemini");
  
  return JSON.parse(text);
}
