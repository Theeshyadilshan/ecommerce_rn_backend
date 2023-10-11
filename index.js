const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const jsonwebtoken = require("jsonwebtoken");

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
