const { validationResult } = require('express-validator')
const taskSchema = require('../models/admin')
const userSchema = require('../models/users')
const path = require('path')
const fs = require('fs')

const httpError = (message, statusCode) => {
    const error = new Error(message)
    error.statusCode = statusCode
    return error
}

// page / limit with safe defaults (limit 0 = no limit)
const paging = query => {
    const page = Math.max(parseInt(query.page) || 1, 1)
    const limit = Math.max(parseInt(query.limit) || 0, 0)
    return { skip: (page - 1) * limit, limit }
}

exports.getTasks = async (req, res, next) => {
    try {
        const { skip, limit } = paging(req.query)
        const totalItems = await taskSchema.countDocuments(res.locals.filter)
        const tasks = await taskSchema.find(res.locals.filter)
            .populate("userId", "-password")
            .sort({ updatedAt: -1 }).skip(skip).limit(limit)
        res.status(200).json({ tasks, totalItems })
    } catch (err) {
        next(err)
    }
}

exports.createTask = async (req, res, next) => {
    try {
        const err = validationResult(req);
        if (!err.isEmpty()) {
            return res.status(400).json({ message: "title invalid", errors: err.array() })
        }
        if (!req.file) {
            throw httpError("No Image Uploaded", 422)
        }
        const user = await userSchema.findById(req.body.userId)
        if (!user) {
            throw httpError("No User Found With This ID...", 404)
        }
        await new taskSchema({
            title: req.body.title,
            userId: req.body.userId,
            image: req.file.path,
            description: req.body.description,
            deadline: req.body.deadline,
        }).save()
        await userSchema.updateOne({ _id: user._id }, { $inc: { assignedTasks: 1 } })
        res.status(201).json({ message: "Task Created Successfully" })
    } catch (err) {
        next(err)
    }
}

exports.editTask = async (req, res, next) => {
    try {
        const err = validationResult(req);
        if (!err.isEmpty()) {
            return res.status(400).json({ message: "title invalid", errors: err.array() })
        }
        let image = req.body.image
        if (req.file) {
            image = req.file.path
        }
        if (!image) {
            throw httpError("No Image Uploaded", 422)
        }
        const task = await taskSchema.findById(req.params.id)
        if (!task) {
            throw httpError("No Task Found With This ID...", 404)
        }
        if (image !== task.image) {
            clearImage(task.image)
        }
        task.title = req.body.title;
        task.description = req.body.description;
        task.deadline = req.body.deadline;
        task.userId = req.body.userId;
        task.image = image;
        await task.save()
        res.status(200).json({ message: "Task Updated Successfully" })
    } catch (err) {
        next(err)
    }
}

exports.deleteTask = async (req, res, next) => {
    try {
        const task = await taskSchema.findByIdAndRemove(req.params.id)
        if (!task) {
            throw httpError("No Task Found With This ID...", 404)
        }
        clearImage(task.image)
        // a completed task was already subtracted from the counter
        if (task.status !== "Complete") {
            await userSchema.updateOne({ _id: task.userId, assignedTasks: { $gt: 0 } }, { $inc: { assignedTasks: -1 } })
        }
        res.status(200).json({ message: "Task Deleted Successfully" })
    } catch (err) {
        next(err)
    }
}

exports.getUserTasks = async (req, res, next) => {
    try {
        const { skip, limit } = paging(req.query)
        const filter = { userId: req.params.id }
        if (typeof req.query.status === 'string' && req.query.status) {
            filter.status = req.query.status
        }
        const tasks = await taskSchema.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit)
        if (!tasks.length) {
            throw httpError("No Tasks Found Assgined To This ID...", 400)
        }
        res.status(200).json({ tasks })
    } catch (err) {
        next(err)
    }
}

exports.taskDetails = async (req, res, next) => {
    try {
        const task = await taskSchema.findById(req.params.id)
        if (!task) {
            throw httpError("No Task Found With This ID...", 400)
        }
        res.status(200).json({ tasks: task })
    } catch (err) {
        next(err)
    }
}

exports.completeTask = async (req, res, next) => {
    try {
        const task = await taskSchema.findById(req.body.id)
        if (!task) {
            throw httpError("No Task Found With This ID...", 400)
        }
        if (task.status !== "Complete") {
            task.status = "Complete"
            await task.save()
            await userSchema.updateOne({ _id: task.userId, assignedTasks: { $gt: 0 } }, { $inc: { assignedTasks: -1 } })
        }
        res.status(200).json({ message: "Task Complete Successfully" })
    } catch (err) {
        next(err)
    }
}

// Only delete files inside the uploads folders, never arbitrary paths
const clearImage = filePath => {
    if (!filePath) return
    const imagesDir = path.join(__dirname, '..', 'images')
    const full = path.resolve(path.isAbsolute(filePath) ? filePath : path.join(__dirname, '..', filePath))
    const allowed = [imagesDir, '/tmp'].some(dir => full.startsWith(dir + path.sep))
    if (allowed) fs.unlink(full, () => { })
}
