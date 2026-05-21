const express = require("express");
const cors = require("cors");
const router = require("./router");
const dotenv = require("dotenv");
const connectDB = require("./db.js");

dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());
app.use(router);
app.use("/ResumeUploads", express.static('./ResumeUploads'))

app.listen(process.env.PORT, () => {
    console.log(
        `Server running on port ${process.env.PORT}`
    );
});