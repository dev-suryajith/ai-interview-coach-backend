const express = require("express");
const { register, login } = require("./controllers/authController");
const { generateInterview, getHistory, getResult, getInterview, submitInterview, deleteInterview, generateInterviewUsingResume } = require("./controllers/interviewController");
const authMiddleware = require("./middleware/authMiddleware");
const upload = require("./middleware/fileUploadMulterMiddleware");
const router = express.Router()


router.post("/register", register);
router.post("/login", login);

router.post("/generate", authMiddleware, generateInterview);
router.get("/history", authMiddleware, getHistory);
router.get("/result/:id", authMiddleware, getResult);
router.put("/getInterview/:id", authMiddleware, getInterview);
router.post("/submit/:id", authMiddleware, submitInterview);
router.post("/delete/:id", authMiddleware, deleteInterview);
router.post("/generate-usingResume", authMiddleware, upload.single("resume"), generateInterviewUsingResume);

module.exports = router;