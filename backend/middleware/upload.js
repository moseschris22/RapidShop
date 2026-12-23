const multer = require('multer');
const storage = multer.memoryStorage();
const allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
];
const fileFilter = (req, file, cb) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
        return cb(null, true);
    }

    return cb(
        new Error(
            'Only JPEG, PNG, WEBP and GIF image files are allowed!'
        ),
        false
    );
};
const upload = multer({
    storage: storage,

    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, 
        files: 5,                  
        fields: 20,                
        fieldSize: 1 * 1024 * 1024 
    }
});
module.exports = upload;
