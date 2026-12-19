
const asyncHandler = require('express-async-handler');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// @desc    Get logged-in user's profile
// @route   GET /api/users/profile
// @access  Private
const getProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    res.status(200).json({
        success: true,
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            createdAt: user.createdAt
        }
    });
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
    const { fullName, email } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
        res.status(404);
        throw new Error('User not found');
    }

    if (fullName !== undefined) {
        if (typeof fullName !== 'string' || fullName.trim().length < 2) {
            res.status(400);
            throw new Error('Full name must contain at least 2 characters');
        }

        user.fullName = fullName.trim();
    }

    if (email !== undefined) {
        if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
            res.status(400);
            throw new Error('Please enter a valid email');
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: user._id }
        });

        if (existingUser) {
            res.status(409);
            throw new Error('Email is already in use');
        }

        user.email = normalizedEmail;
    }

    await user.save();

    res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email
        }
    });
});

// @desc    Change user password
// @route   PUT /api/users/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        res.status(400);
        throw new Error('Please provide current and new passwords');
    }

    if (newPassword.length < 6) {
        res.status(400);
        throw new Error('New password must be at least 6 characters long');
    }

    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
        res.status(404);
        throw new Error('User not found');
    }

    const isPasswordCorrect = await bcrypt.compare(
        currentPassword,
        user.password
    );

    if (!isPasswordCorrect) {
        res.status(401);
        throw new Error('Current password is incorrect');
    }

    const isSamePassword = await bcrypt.compare(
        newPassword,
        user.password
    );

    if (isSamePassword) {
        res.status(400);
        throw new Error('New password must be different from current password');
    }

    user.password = await bcrypt.hash(newPassword, 12);

    await user.save();

    res.status(200).json({
        success: true,
        message: 'Password changed successfully. Please login again.'
    });
});

module.exports = {
    getProfile,
    updateProfile,
    changePassword
};
