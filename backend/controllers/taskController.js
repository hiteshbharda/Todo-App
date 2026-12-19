
const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Task = require('../models/Task');

// Validate MongoDB Task ID
const validateTaskId = (id, res) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error('Invalid task ID');
    }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = asyncHandler(async (req, res) => {
    const { title, description, priority, dueDate } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
        res.status(400);
        throw new Error('Task title is required');
    }

    if (priority && !['Low', 'Medium', 'High'].includes(priority)) {
        res.status(400);
        throw new Error('Priority must be Low, Medium or High');
    }

    let parsedDueDate = null;

    if (dueDate) {
        parsedDueDate = new Date(dueDate);

        if (Number.isNaN(parsedDueDate.getTime())) {
            res.status(400);
            throw new Error('Invalid due date');
        }
    }

    const task = await Task.create({
        user: req.user._id,
        title: title.trim(),
        description,
        priority: priority || 'Medium',
        dueDate: parsedDueDate
    });

    res.status(201).json({
        success: true,
        message: 'Task created successfully',
        task
    });
});

// @desc    Get all tasks with search and filters
// @route   GET /api/tasks
// @access  Private
const getTasks = asyncHandler(async (req, res) => {
    const { search, priority, status } = req.query;

    const filter = {
        user: req.user._id
    };

    // Search tasks by title or description
    if (search) {
        const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        filter.$or = [
            { title: { $regex: safeSearch, $options: 'i' } },
            { description: { $regex: safeSearch, $options: 'i' } }
        ];
    }

    // Priority filter
    if (priority) {
        if (!['Low', 'Medium', 'High'].includes(priority)) {
            res.status(400);
            throw new Error('Invalid priority filter');
        }

        filter.priority = priority;
    }

    // Status and due-date filters
    const now = new Date();

    if (status === 'completed') {
        filter.isCompleted = true;
    } else if (status === 'pending') {
        filter.isCompleted = false;
    } else if (status === 'overdue') {
        filter.isCompleted = false;
        filter.dueDate = { $lt: now, $ne: null };
    } else if (status === 'upcoming') {
        filter.isCompleted = false;
        filter.dueDate = { $gte: now };
    } else if (status && status !== 'all') {
        res.status(400);
        throw new Error('Invalid status filter');
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: tasks.length,
        tasks
    });
});

// @desc    Get a single task
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = asyncHandler(async (req, res) => {
    validateTaskId(req.params.id, res);

    const task = await Task.findOne({
        _id: req.params.id,
        user: req.user._id
    });

    if (!task) {
        res.status(404);
        throw new Error('Task not found');
    }

    res.status(200).json({
        success: true,
        task
    });
});

// @desc    Update a task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = asyncHandler(async (req, res) => {
    validateTaskId(req.params.id, res);

    const { title, description, priority, dueDate } = req.body;

    const task = await Task.findOne({
        _id: req.params.id,
        user: req.user._id
    });

    if (!task) {
        res.status(404);
        throw new Error('Task not found');
    }

    if (title !== undefined) {
        if (typeof title !== 'string' || !title.trim()) {
            res.status(400);
            throw new Error('Task title cannot be empty');
        }

        task.title = title.trim();
    }

    if (description !== undefined) {
        if (typeof description !== 'string') {
            res.status(400);
            throw new Error('Description must be text');
        }

        task.description = description;
    }

    if (priority !== undefined) {
        if (!['Low', 'Medium', 'High'].includes(priority)) {
            res.status(400);
            throw new Error('Invalid priority');
        }

        task.priority = priority;
    }

    if (dueDate !== undefined) {
        if (dueDate === null || dueDate === '') {
            task.dueDate = null;
        } else {
            const parsedDueDate = new Date(dueDate);

            if (Number.isNaN(parsedDueDate.getTime())) {
                res.status(400);
                throw new Error('Invalid due date');
            }

            task.dueDate = parsedDueDate;
        }
    }

    await task.save();

    res.status(200).json({
        success: true,
        message: 'Task updated successfully',
        task
    });
});

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = asyncHandler(async (req, res) => {
    validateTaskId(req.params.id, res);

    const task = await Task.findOneAndDelete({
        _id: req.params.id,
        user: req.user._id
    });

    if (!task) {
        res.status(404);
        throw new Error('Task not found');
    }

    res.status(200).json({
        success: true,
        message: 'Task deleted successfully'
    });
});

// @desc    Mark task complete or reopen it
// @route   PATCH /api/tasks/:id/complete
// @access  Private
const toggleTaskCompletion = asyncHandler(async (req, res) => {
    validateTaskId(req.params.id, res);

    const task = await Task.findOne({
        _id: req.params.id,
        user: req.user._id
    });

    if (!task) {
        res.status(404);
        throw new Error('Task not found');
    }

    task.isCompleted = !task.isCompleted;
    task.completedAt = task.isCompleted ? new Date() : null;

    await task.save();

    res.status(200).json({
        success: true,
        message: task.isCompleted
            ? 'Task marked as completed'
            : 'Task reopened successfully',
        task
    });
});

// @desc    Get dashboard statistics
// @route   GET /api/tasks/dashboard
// @access  Private
const getDashboardStats = asyncHandler(async (req, res) => {
    const now = new Date();

    const userFilter = {
        user: req.user._id
    };

    const [pending, completed, overdue, upcoming] = await Promise.all([
        Task.countDocuments({
            ...userFilter,
            isCompleted: false
        }),

        Task.countDocuments({
            ...userFilter,
            isCompleted: true
        }),

        Task.countDocuments({
            ...userFilter,
            isCompleted: false,
            dueDate: { $lt: now, $ne: null }
        }),

        Task.countDocuments({
            ...userFilter,
            isCompleted: false,
            dueDate: { $gte: now }
        })
    ]);

    res.status(200).json({
        success: true,
        statistics: {
            pending,
            completed,
            overdue,
            upcoming
        }
    });
});

module.exports = {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask,
    toggleTaskCompletion,
    getDashboardStats
};
