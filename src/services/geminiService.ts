import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function identificarPecaPelaImagem(base64Image: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY não configurada.");
  }

  const prompt = `Identifique esta peça automotiva na imagem. 
  Retorne um JSON com a categoria da peça, o nome técnico mais comum, códigos OEM prováveis (se visíveis ou conhecidos para esta peça) e uma breve descrição.
  Seja preciso.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { mimeType: "image/jpeg", data: base64Image } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          categoria: { type: Type.STRING },
          nomePeca: { type: Type.STRING },
          codigosOEM: { type: Type.ARRAY, items: { type: Type.STRING } },
          descricao: { type: Type.STRING },
          confianca: { type: Type.NUMBER, description: "Score de 0 a 1" },
          especificacoesTecnicas: { 
            type: Type.OBJECT,
            properties: {
              material: { type: Type.STRING },
              dimensoes: { type: Type.STRING }
            }
          }
        },
        required: ["categoria", "nomePeca", "confianca"]
      }
    }
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Erro ao processar JSON do Gemini", e);
    return null;
  }
}

export async function buscarMelhoresOfertasNaWeb(pecaNome: string, codigosOEM: string[]) {
  const prompt = `Atue como um comprador de autopeças. Pesquise valores Reais e atuais para a peça "${pecaNome}" com os códigos OEM: ${codigosOEM.join(', ')}.
  Retorne 3 a 5 ofertas simuladas baseadas em fornecedores reais como Mercado Livre, Canal da Peça e AutoZ.
  Para cada oferta, inclua: nome do fornecedor, preço em Reais, custo de frete, prazo de entrega em dias e a reputação do vendedor (0 a 5).`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            nomeFornecedor: { type: Type.STRING },
            preco: { type: Type.NUMBER },
            custoEnvio: { type: Type.NUMBER },
            prazoEntregaDays: { type: Type.NUMBER },
            reputacao: { type: Type.NUMBER },
            urlCompra: { type: Type.STRING }
          },
          required: ["nomeFornecedor", "preco", "prazoEntregaDays", "reputacao"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Erro ao buscar ofertas", e);
    return [];
  }
}
