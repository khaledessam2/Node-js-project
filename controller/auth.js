
const {validationResult} = require('express-validator')
const User = require('../models/users');
const bcrypt = require("bcryptjs")
const jwt = require('jsonwebtoken')
exports.login = (req , res , next) => {
    let userLogedIn;
    const error = validationResult(req);
    if(!error.isEmpty()) {
        const err = new Error("Validation Failed");
        err.statusCode = 422;
        err.data = error.array()
        throw err
    }

    const email = req.body.email;
    const password = req.body.password;
    const role = req.body.role;

    User.findOne({email:email}).then(user => {
        if(!user) {
            const err = new Error("A user with this email could be not found");
            err.statusCode = 401;
            throw err
        }
        userLogedIn = user
        return bcrypt.compare(password , user.password);
    }).then(loged => {
        if(!loged) {
            const err = new Error("Invalid Password");
            err.statusCode = 401;
            throw err
        }
        if(userLogedIn.role == role) return userLogedIn
    }).then(checkRole => {
        if(!checkRole) {
            const err = new Error("Invalid User Role");
            err.statusCode = 401;
            throw err
        }
        return  checkRole
      
    }).then(finalUser => {
        if(finalUser) {
            if(userLogedIn.role == 'user' && userLogedIn.status !== 'Active') {
                const err = new Error("Your Account is In-Active .. Please Contact with Adminstrator");
                err.statusCode = 401;
                throw err
            }else {
                let token = jwt.sign({
                    email:userLogedIn.email,
                    userId : userLogedIn._id.toString()
                },process.env.JWT_SECRET , {expiresIn:"1h"})
                res.status(200).json({
                    userId: userLogedIn._id.toString(),
                    token:token
                }) 
            }
            
        }
    }) .catch(err => {
        if(!err.statusCode) {
            err.statusCode = 500
        }
        next(err)
    })
}

exports.register = (req , res , next) => {
    let userLogedIn;
    const error = validationResult(req);
    if(!error.isEmpty()) {
        const err = new Error("Validation Failed");
        err.statusCode = 422;
        err.data = error.array()
        throw err
    }

    const email = req.body.email;
    const username = req.body.username;
    const password = req.body.password;
    User.findOne({email:email}).then(user => {
        if(user) {
            const err = new Error("A user with this email already exist");
            err.statusCode = 400;
            throw err
        }else {
            return user;
        }
    }).then(result => {
        if(!result) {
            return bcrypt.hash(password , 12).then(hashResult => {
                let newUser = new User({
                    email:email,
                    password:hashResult,
                    username:username
                })
                return newUser.save()
            }).then(success => {
                let token = jwt.sign({
                    email:email,
                    userId : success._id.toString()
                },process.env.JWT_SECRET , {expiresIn:"1h"})
                res.status(201).json({
                    userId: success._id.toString(),
                    token:token
                })
            })
        }
    }).catch(err => {
        if(!err.statusCode) {
            err.statusCode = 500
        }
        next(err)
    })
}

exports.getUsers = async (req , res , next) => {
    try {
        const currentPage = Math.max(parseInt(req.query.page) || 1, 1),
              limit = Math.max(parseInt(req.query.limit) || 0, 0);
        const filter = {
            ...res.locals.userfilter ,
            _id: { $ne:req.userData.userId }
        };
        const totalItems = await User.countDocuments(filter);
        const users = await User.find(filter).select('-password').sort({ updatedAt: -1 }).skip((currentPage - 1) * limit).limit(limit);
        res.status(200).json({ users: users, totalItems: totalItems })
    } catch (err) {
        next(err)
    }
}

exports.deleteUser = async (req, res, next) => {
    try {
        const user = await User.findByIdAndRemove(req.params.id);
        if (!user) {
            const error = new Error("No User Found With This ID...")
            error.statusCode = 404;
            throw error
        }
        res.status(200).json({ massage: "User Deleted Successfully" })
    } catch (err) {
        next(err)
    }
}

exports.changeUserStatus = async (req , res , next) => {
    try {
        const user = await User.findById(req.body.id);
        if (!user) {
            const error = new Error("No User Found With This ID...")
            error.statusCode = 404;
            throw error
        }
        user.status = (req.body.status == "Active") ? "In-Active" : "Active"
        const success = await user.save()
        success.password = undefined
        res.status(200).json({
            user: success,
            massage:"User Status Changed Successfully"
        })
    } catch (err) {
        next(err)
    }
}
