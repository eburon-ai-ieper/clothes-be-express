import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

// Load .env variables
dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const app = express();
const ai = new GoogleGenAI({apiKey: GEMINI_API_KEY});

const PORT = process.env.PORT || 5000;
const FrontendUrl = process.env.FRONTEND_URL;

app.use(cors({
    origin: FrontendUrl
}))

app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// Routes
app.get("/", (req, res) => {
  res.send("Hello, Express with ES6 imports!");
});

app.post("/edit-image", async (req, res) => {
  try {
    const { weight, height, photo } = req.body;
    console.log("Received data:", { weight, height, photo: photo ? "present" : "absent" });

    if (!photo) {
      return res.status(400).json({ error: "Missing image"});
    }

    const contents = [
      {
        inlineData: {
          mimeType: "image/png",
          data: photo.replace(/^data:image\/\w+;base64,/, ""), // clean base64
        },
      },
      {
        "text": "Using the provided image of a person, modify ONLY the visible clothing. Do not change, recreate, or re-render the person’s body, face, hair, background, pose, framing, proportions, lighting, or perspective in any way. Keep every other pixel of the image identical to the input unless it is necessary to realistically blend the new clothes. Do NOT extend the photo or show the person’s full height if it is not visible in the original. Only modify what is visible. Preserve the image’s crop, composition, background, and camera angle exactly as they are. Replace the current clothes with an elegant Claude-Bonucci–style formal suit featuring: • A long, tailored cream-beige jacket (warm ivory tone) extending to mid-thigh length, with one single-button closure slightly below the waistline. • A slim, structured silhouette with smooth shoulders and a precise fit. • A Mandarin (Nehru) collar in matching cream-beige color — short, narrow, collarless look, with no lapels. • Matte, fine-wool or wool-blend fabric with a soft, refined finish. • Two subtle diagonal waist pockets and a small, clean central opening below the single button. • Underneath: a fitted black high-neck shirt (turtleneck or slim mandarin collar). • If the lower part of the body is visible: black, straight-cut tailored trousers and glossy black dress shoes. • If not visible, do not invent or generate new body parts — leave the crop as it is. Make sure the new clothing naturally follows the person’s posture, contours, and lighting from the original image. Maintain all shadows, highlights, and reflections exactly as they appear in the input. STRICT INSTRUCTIONS: - Do NOT alter the person’s face, hair, hands, or body shape. - Do NOT add accessories (ties, belts, jewelry, hats, scarves). - Do NOT change or blur the background. - Do NOT crop or expand the image. - Do NOT generate a different person or full-body image if the input is not full-body. - Only replace visible clothing realistically and seamlessly. ${height ? ` The person's height is ${height} cm.` : ''}${weight ? ` The person's body weight is ${weight} kg.` : ''}"
      }


    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents,
    });

    const candidate = response.candidates?.[0];
    const parts = candidate?.content.parts;

    if (!parts || !Array.isArray(parts)) {
      return res.status(500).json({ error: "Invalid llm response" });
    }

    const imagePart = parts?.find(p => p.inlineData);

    if (!imagePart) {
      return res.status(500).json({ error: "No image generated" });
    }

    const resultBase64 = imagePart.inlineData.data;

    return res.json({
      image: `data:image/png;base64,${resultBase64}`
    });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: `Something went wrong ${JSON.stringify(err)}` });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
