import { body, param, query, validationResult } from 'express-validator'

export const validate = (validations) => {
    return async (req, res, next) => {
        try {
            await Promise.all(validations.map(validation => validation.run(req)))

            const errors = validationResult(req)
            if (errors.isEmpty()) {
                return next()
            }
            
            const extractedErrors = errors.array().map(err => ({
                field: err.path,
                message: err.msg
            }))

            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: extractedErrors
            })
        } catch (error) {
            next(error)
        }
    }
}

export const commonValidations = {
    pagination: [
        query('page')
            .optional()
            .isInt({ min: 1 })
            .withMessage('Page must be a positive integer'),
        query('limit')
            .optional()
            .isInt({ min: 1, max: 100 })
            .withMessage("Limit must be between 1 and 100")
    ],
    email: body('email')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    name: body('name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Name must be between 2 and 50 characters'),
    password: body('password')
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters long")
}

export const validateSignUp = validate([
    commonValidations.name,
    commonValidations.email,
    commonValidations.password
])

export const validateSignIn = validate([
    commonValidations.email,
    body('password')
        .notEmpty()
        .withMessage('Password is required')
])