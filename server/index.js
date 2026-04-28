import { config } from "dotenv";
config();
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import { retrieveContext } from "./rag.js";

console.log("GROQ_API_KEY:", process.env.GROQ_API_KEY);

const app = express();
const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

app.use(cors());
app.use(express.json());

app.post("/api/chat", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || question.trim().length === 0) {
      return res.status(400).json({ error: "La pregunta es obligatoria." });
    }

    const contextDocs = retrieveContext(question);
    const context = contextDocs
      .map((doc) => `Titulo: ${doc.title}\nContenido: ${doc.content}`)
      .join("\n\n");

    const completion = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content:
            "Eres un asistente que responde preguntas sobre la documentacion de un proyecto de software. Responde solo usando el contexto proporcionado. Si la informacion no esta en el contexto, di que no tienes informacion suficiente."
        },
        {
          role: "user",
          content: `Contexto:\n${context || "No se encontro contexto relevante."}\n\nPregunta:\n${question}`
        }
      ]
    });

    res.json({
      answer: completion.choices[0].message.content,
      sources: contextDocs.map((doc) => doc.title)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al generar la respuesta." });
  }
});

const port = process.env.PORT || 3001;

app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});