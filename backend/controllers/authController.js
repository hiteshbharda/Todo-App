
const asyncHandler = require('express-async-handler');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT Token
const generateToken = (userId) => {
    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
        res.status(400);
        throw new Error('Please provide full name, email and password');
    }

    if (password.length < 6) {
        res.status(400);
        throw new Error('Password must be at least 6 characters long');
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        res.status(409);
        throw new Error('Email is already registered');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
        fullName: fullName.trim(),
        email: normalizedEmail,
        password: hashedPassword
    });

    res.status(201).json({
        success: true,
        message: 'Registration successful',
        token: generateToken(user._id),
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email
        }
    });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400);
        throw new Error('Please provide email and password');
    }

    const user = await User.findOne({
        email: email.trim().toLowerCase()
    }).select('+password');

    if (!user || !(await bcrypt.compare(password, user.password))) {
        res.status(401);
        throw new Error('Invalid email or password');
    }

    res.status(200).json({
        success: true,
        message: 'Login successful',
        token: generateToken(user._id),
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email
        }
    });
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
const logoutUser = asyncHandler(async (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Logout successful. Please remove the token from your device.'
    });
});

module.exports = {
    registerUser,
    loginUser,
    logoutUser
};
