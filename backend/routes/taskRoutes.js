
const express = require('express');
const router = express.Router();

const {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask,
    toggleTaskCompletion,
    getDashboardStats
} = require('../controllers/taskController');

const { protect } = require('../middleware/authMiddleware');

// All task APIs require JWT authentication
router.use(protect);

// Dashboard statistics
router.get('/dashboard', getDashboardStats);

// Create and retrieve tasks
router.route('/')
    .post(createTask)
    .get(getTasks);

// Retrieve, update and delete individual tasks
router.route('/:id')
    .get(getTaskById)
    .put(updateTask)
    .delete(deleteTask);

// Complete or reopen a task
router.patch('/:id/complete', toggleTaskCompletion);

module.exports = router;
