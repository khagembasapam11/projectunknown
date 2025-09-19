const express = require('express');
const multer = require('multer');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const app = express();
const port = process.env.PORT || 3000;


const storage = multer.memoryStorage();
const upload = multer({ storage: storage });


const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});


app.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).send('No file uploaded.');
  }

  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: req.file.originalname,
    Body: req.file.buffer,
    ContentType: req.file.mimetype,
  };

  try {
    const command = new PutObjectCommand(params);
    await s3Client.send(command);
    res.status(200).send(`Image '${req.file.originalname}' uploaded successfully!`);
  } catch (error) {
    console.error('Error uploading to S3:', error);
    res.status(500).send('Failed to upload image.');
  }
});


app.get('/image/:key', async (req, res) => {
  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: req.params.key,
  };

  try {
    const command = new GetObjectCommand(params);

    const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

  } catch (error) {
    console.error('Error fetching image from S3:', error);
    res.status(500).send('Failed to retrieve image.');
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});