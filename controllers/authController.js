const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const users = require("../models/userModel");

exports.register = async (req, res) => {
    console.log('register');
    
    try {
        const { username, email, password } = req.body;

        const existingUser = await users.findOne({ email });

        if (existingUser) {
            return res.status(400).json("User already exists");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await users.create({
            username,
            email,
            password: hashedPassword,
        });

        res.status(201).json(user);
    } catch (err) {
        res.status(500).json(err);
    }
};

exports.login = async (req, res) => {
    console.log('login');

    try {
        const { email, password } = req.body;

        const user = await users.findOne({ email });

        if (!user) {
            return res.status(400).json("Invalid credentials");
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json("Invalid credentials");
        }

        const token = jwt.sign(
            {
                id: user._id,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d",
            }
        );

        res.status(200).json({
            token,
            user,
        });
    } catch (err) {
        res.status(500).json(err);
    }
};