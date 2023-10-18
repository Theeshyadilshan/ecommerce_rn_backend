const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const jwt = require("jsonwebtoken");
const bcryptjs = require("bcryptjs");

const app = express();
const port = 3000;
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

mongoose
  .connect(
    "mongodb+srv://amandachaturi:WOn89a9LI66YIK2I@cluster0.itagr0x.mongodb.net/ecommerce_rn?retryWrites=true&w=majority"
  )
  .then(() => {
    console.log("connected to mongodb");
  })
  .catch((error) => console.log(error));

app.listen(port, () => console.log("server is running on port 3000"));

const User = require("./models/User");
const Order = require("./models/Order");

const sendVerificationEmail = async (email, verificationToken) => {
  return new Promise((resolve, reject) => {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: "amandachaturi@gmail.com",
        pass: "fmel keou svsf wksf",
      },
    });
    const mailOptions = {
      from: "amazon.com",
      to: email,
      subject: "Email verification code",
      text: `Please click the following link to verify your email: http://192.168.1.80:3000/verify/${verificationToken}`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.log(error);
        reject(error); // Reject the promise if there's an error
      } else {
        console.log("Email sent");
        resolve(info); // Resolve the promise if the email is sent successfully
      }
    });
  });
};

app.post("/register", async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }
    const salt = await bcryptjs.genSalt(10);
    const hashedPassword = await bcryptjs.hash(password, salt);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
    });
    newUser.verificationToken = crypto.randomBytes(20).toString("hex");
    await newUser.save();
    await sendVerificationEmail(newUser.email, newUser.verificationToken);
    res.status(200).json({ message: "registration successfully" });
  } catch (error) {
    res.status(500).json({ message: error });
  }
});

app.get("/verify/:token", async (req, res) => {
  try {
    const token = req.params.token;
    const user = await User.findOne({ verificationToken: token });
    if (!user) {
      return res.status(404).json({ message: "invalid verification code" });
    }
    user.verified = true;
    user.verificationToken = undefined;
    await user.save();
    const htmlResponse = `
    <html>
      <head>
        <style>
          h1 {
            text-align: center;
          }
        </style>
      </head>
      <body>
        <h1>Your Email has successfully verified</h1>
      </body>
    </html>
  `;

    res.setHeader("Content-Type", "text/html");
    res.status(200).send(htmlResponse);
  } catch (error) {
    res.status(500).json({ message: error });
  }
});
const secretKey = "jwt";
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    const passwordMatch = await bcryptjs.compare(password, user.password);
    if (passwordMatch) {
      const token = jwt.sign({ userId: user._id }, secretKey);
      return res.status(200).json({ token });
    } else {
      return res.status(401).json({ message: "Invalid password" });
    }
  } catch (error) {
    res.status(500).json({ message: error });
  }
});

app.post("/addresses", async (req, res) => {
  try {
    const { userId, address } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "user not found" });
    }
    user.addresses.push(address);
    await user.save();
    res.status(200).json({ message: "address created successfully" });
  } catch (error) {
    res.status(500).json({ message: error });
  }
});
app.get("/addresses/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "user not found" });
    }

    res.status(200).json({ addresses: user.addresses });
  } catch (error) {
    res.status(500).json({ message: error });
  }
});
app.post("/orders", async (req, res) => {
  try {
    const { userId, cartItems, totalPrice, shippingAddress, paymentMethod } =
      req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "user not found" });
    }
    const products = cartItems.map((item) => ({
      name: item.title,
      quantity: item.quantity,
      price: item.price,
      image: item.image,
    }));
    const order = new Order({
      user: userId,
      products,
      totalPrice,
      shippingAddress,
      paymentMethod,
    });
    await order.save();
    return res.status(200).json({ message: "order created successfully" });
  } catch (error) {
    res.status(500).json({ message: error });
  }
});
app.get("/profile/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "user not found" });
    }
    return res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: error });
  }
});
app.get("/orders/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    const orders = await Order.find({
      user: userId,
    });
    if (orders.length === 0) {
      return res.status(404).json({ message: "No orders found for this user" });
    }
    return res.status(200).json({ orders });
  } catch (error) {
    res.status(500).json({ message: error });
  }
});
