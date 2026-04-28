import fs from "node:fs";

const rawDocs = fs.readFileSync("./server/data/knowledge-base.json", "utf-8");
const docs = JSON.parse(rawDocs);

function scoreDocument(question, document) {
  const words = question
    .toLowerCase()
    .split(/\W+/)
    .filter((word) => word.length > 3);

  const text = `${document.title} ${document.content}`.toLowerCase();

  return words.reduce((score, word) => {
    return text.includes(word) ? score + 1 : score;
  }, 0);
}

export function retrieveContext(question) {
  return docs
    .map((doc) => ({
      ...doc,
      score: scoreDocument(question, doc)
    }))
    .filter((doc) => doc.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}