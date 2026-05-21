const multer = require('multer')

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "./ResumeUploads")
    },
    filename: (req, file, cb) => {
        cb(null, `${file.originalname}-${Date.now()}`)
    }

})

const fileFilter = (req, file, cb) => {
    if (file.mimetype == 'application/pdf' || file.mimetype == 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.mimetype == 'application/msword') {
        cb(null, true)
    } else {
        cb(null, false)
        return cb(new Error("Accepts only pdf, doc and docx files"))
    }
}

const multerConfig = multer({
    storage,
    fileFilter
})

module.exports = multerConfig