const mongoose = require("mongoose");

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
    },

    role: {
      type: String,
    },

    level: {
      type: String,
    },

    techstack: {
      type: String,
    },

    questions: [String],

    answers: [String],

    score: {
      type: Number,
    },

    feedback: [
      {
        summary: String,
        strengths: [String],
        improvements: [String],
      },
    ],

    tips: [String],
  },

  {
    timestamps: true,
  }
);

const interviews = mongoose.model("interviews", interviewSchema);

module.exports = interviews;