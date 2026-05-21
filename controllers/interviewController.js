const { GoogleGenerativeAI } = require("@google/generative-ai");
const interviews = require("../models/interviewModel");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const fs = require("fs");

const genAI = new GoogleGenerativeAI(
    "AIzaSyBfw6QMSSZhMDhU_uC0zqkpcs10yNGpb5w"
);

exports.generateInterview = async (req, res) => {
    console.log('generateInterview');

    try {
        const { role, level, techstack, count } = req.body;

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
        });

        const prompt = `
Generate ${count} interview questions
for a ${level} ${role}.

Tech stack: ${techstack}

Return ONLY a raw JSON array.
Do not use markdown.
`;

        const result = await model.generateContent(prompt);

        const response = await result.response;

        const text = response.text();

        console.log(text);

        const cleanedText = text
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        const questions = JSON.parse(cleanedText);

        const interview = await interviews.create({
            userId: req.user.id,
            role,
            level,
            techstack,
            questions,
        });

        res.status(201).json({
            interviewId: interview._id,
            questions,
        });

    } catch (err) {
        console.log(err);

        res.status(500).json({
            message: "Failed to generate interview",
            error: err.message,
        });
    }
};
exports.generateInterviewUsingResume = async (req, res) => {
    try {

        if (!req.file) {
            return res.status(400).json({
                message: "Resume file is required",
            });
        }

        const { count = 5 } = req.body;
        const fileType = req.file.mimetype;
        let resumeText = "";
        const extractors = {

            "application/pdf": async () => {

                const pdfData = await pdfParse(
                    fs.readFileSync(req.file.path)
                );

                return pdfData.text;
            },

            "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
                async () => {

                    const result =
                        await mammoth.extractRawText({
                            path: req.file.path,
                        });

                    return result.value;
                },

            "text/plain": async () => {

                return fs.readFileSync(
                    req.file.path,
                    "utf-8"
                );
            },
        };

        if (fileType === "application/msword") {

            return res.status(400).json({
                message:
                    ".doc files are not supported. Please upload PDF, DOCX, or TXT.",
            });
        }

        if (!extractors[fileType]) {

            return res.status(400).json({
                message:
                    "Only PDF, DOCX, and TXT files are supported",
            });
        }

        resumeText =
            await extractors[fileType]();

        resumeText = resumeText
            .replace(/\s+/g, " ")
            .trim();

        if (!resumeText) {

            return res.status(400).json({
                message:
                    "Could not extract text from resume",
            });
        }

        const model =
            genAI.getGenerativeModel({
                model: "gemini-2.5-flash",
            });

        const prompt = `
You are an AI interview coach.

Analyze this resume carefully.

Your tasks:
1. Identify the candidate's probable job role
2. Identify the experience level
3. Identify the primary tech stack/skills
4. Generate ${count} personalized interview questions

Resume:
${resumeText}

Return ONLY valid raw JSON in this exact format:

{
  "role": "Frontend Developer",
  "level": "Intermediate",
  "techstack": "React, Node.js, MongoDB",
  "questions": [
    "Question 1",
    "Question 2"
  ]
}

Rules:
- No markdown
- No explanations
- No extra text
`;

        const aiResult = await model.generateContent(prompt);

        const response = await aiResult.response;

        const rawText = response.text();

        console.log(rawText);

        const cleanedText = rawText
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        let parsedData;

        try {

            parsedData =
                JSON.parse(cleanedText);

        } catch (err) {

            console.log(
                "JSON Parse Error:",
                err
            );

            return res.status(500).json({
                message:
                    "AI returned invalid JSON format",
            });
        }

        const role = parsedData.role || "Unknown Role";

        const level = parsedData.level || "Intermediate";

        const techstack = parsedData.techstack || "General";

        const questions =
            parsedData.questions
                ?.filter(
                    (question) =>
                        typeof question ===
                        "string"
                )
                ?.map((question) =>
                    question.trim()
                )
                ?.filter(Boolean) || [];

        if (!questions.length) {

            return res.status(500).json({
                message:
                    "No valid questions generated",
            });
        }

        const interview =
            await interviews.create({
                userId: req.user.id,
                role,
                level,
                techstack,
                questions,
            });

        return res.status(201).json({
            interviewId: interview._id,
            role,
            level,
            techstack,
            questions,
        });

    } catch (err) {

        console.log(err);

        return res.status(500).json({
            message:
                "Failed to generate interview using resume",

            error: err.message,
        });
    }
};
exports.getInterview = async (req, res) => {
    console.log(req.params.id);

    try {
        const interview = await interviews.findById(
            req.params.id
        );

        res.status(200).json(interview);
    } catch (err) {
        res.status(500).json(err);
    }
};
exports.submitInterview = async (req, res) => {
    try {

        const { answers } = req.body;

        const interview =
            await interviews.findById(
                req.params.id
            );

        if (!interview) {

            return res.status(404).json({
                message:
                    "Interview not found",
            });
        }

        interview.answers = answers;

        const model =
            genAI.getGenerativeModel({
                model: "gemini-2.5-flash",
            });

        const prompt = `
You are an AI technical interviewer.

Interview Role:
${interview.role}

Difficulty:
${interview.level}

Questions:
${JSON.stringify(interview.questions)}

Candidate Answers:
${JSON.stringify(answers)}

Evaluate the candidate carefully.

Return ONLY valid raw JSON in this exact format:

{
  "score": 85,

  "summary": "Short overall evaluation summary",

  "strengths": [
    "Strength 1",
    "Strength 2",
    "Strength 3"
  ],

  "improvements": [
    "Improvement 1",
    "Improvement 2"
  ],

  "tips": [
    "Tip 1",
    "Tip 2",
    "Tip 3"
  ]
}

Rules:
- No markdown
- No explanations
- No extra text
- strengths must be short bullet points
- improvements must be short bullet points
- tips must be actionable interview tips
`;

        const result =
            await model.generateContent(
                prompt
            );

        const response =
            await result.response;

        const rawText =
            response.text();

        console.log(rawText);

        const cleanedText = rawText
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        let aiResult;

        try {

            aiResult =
                JSON.parse(cleanedText);

        } catch (err) {

            console.log(
                "JSON Parse Error:",
                err
            );

            return res.status(500).json({
                message:
                    "AI returned invalid JSON format",
            });
        }

        interview.score =
            aiResult.score || 0;

        interview.feedback = {

            summary:
                aiResult.summary ||
                "",

            strengths:
                aiResult.strengths ||
                [],

            improvements:
                aiResult.improvements ||
                [],
        };

        interview.tips =
            aiResult.tips || [];

        await interview.save();

        return res.status(200).json({
            resultId:
                interview._id,
        });

    } catch (err) {

        console.log(
            "Interview Evaluation Error:",
            err
        );

        return res.status(500).json({
            message:
                "Failed to evaluate interview",

            error: err.message,
        });
    }
};
exports.getResult = async (req, res) => {
    console.log(req.params.id);
    try {
        const result = await interviews.findById(req.params.id);

        res.status(200).json(result);
    } catch (err) {
        res.status(500).json(err);
    }
};
exports.getHistory = async (req, res) => {
    try {
        const history = await interviews.find({
            userId: req.user.id,
        }).sort({ createdAt: -1 });

        res.status(200).json(history);
    } catch (err) {
        res.status(500).json(err);
    }
};
exports.deleteInterview = async (req, res) => {
    console.log(req.params.id);
    try {
        const result = await interviews.findByIdAndDelete(req.params.id);

        res.status(200).json(result);
    } catch (err) {
        res.status(500).json(err);
    }
}