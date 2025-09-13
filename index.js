const express= require("express")
const cors = require("cors");
const jwt= require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const port= process.env.PORT || 5000
require("dotenv").config();

const app = express()
app.use(express.json())
app.use(cookieParser());
app.use(cors({
  origin: "http://localhost:5173",  // frontend URL (React Vite)
  credentials: true, // allow sending cookies
}))




//database user name:  localNeedFinderApp
// db password : LjwrQTZbrPSWLdi9

// console.log(process.env.JWT_SECRET)


const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
// const uri = "mongodb+srv://<db_username>:<db_password>@cluster0.n56jqmz.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
const uri = `mongodb+srv://${process.env.db_name}:${process.env.db_password}@cluster0.n56jqmz.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


async function run() {
  try {
     
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    const userCollection = client.db("localNeedFinder").collection("users");
    const postsCollection = client.db("localNeedFinder").collection("posts");

    // middlewire

    const verifyToken=(req, res, next)=>{
   const authHeader = req.headers['authorization'];
   
  const token = authHeader && authHeader.split(" ")[1];
  
  if(!token){
    return res.status(401).send({ message: "No token, authorization denied" })
  }
 
   jwt.verify(token, process.env.JWT_SECRET,(err,decode)=>{
      if(err){
        return res.status(401).send({message:"forbidden access"})
      }
      req.user=decode
       next()
    })
 
}
    

    // token create when user login
    app.post('/jwt', async(req,res)=>{
      const user=req.body
      const token= jwt.sign(user, process.env.JWT_SECRET, {expiresIn:'5d'})
      res.send({'token':token})
      
    })
    // token remove when user logout
   
    // user create
    app.post("/users", async(req,res)=>{
    const user= req.body
    const result= await userCollection.insertOne(user)
    res.send(result)

})

app.get('/users', async(req,res)=>{
    const result= await userCollection.find().toArray()
    res.send(result)

})
// specific user find 
app.get('/user/profile',verifyToken, async(req,res)=>{
  const email=req.query.email
//  console.log('user/profile',email)
  // token check
  if(req.user.email !== email){
    return res.status(403).send({message:"forbidden access from user/profile route"})
  }
 
  let query={}
  if(req.query?.email){
    query={email}
  }
    const result= await userCollection.findOne(query)
  res.send(result)
})
// specific user find 
app.get('/user/profile/:id', async(req,res)=>{
  const id=req.params.id
  const user={_id: new ObjectId(id)}
  // console.log(id)
  const result= await userCollection.findOne(user)
  res.send(result)
})
// update user profile
app.put('/user/profile/:id', async(req,res)=>{
  const query= {_id: new ObjectId(req.params.id)}
 const user=req.body
  const options = { upsert: true };
  const updateUser={
    $set:{
name:user.name,
email:user.email,
phoneNumber:user.phoneNumber,
city:user.city,
age:user.age,
blood:user.blood,
gender:user.gender,
service:user.service,
    }
  }
  
  const result= await userCollection.updateOne(query, updateUser, options)
  res.send(result)
})
// post create
app.post('/posts',verifyToken, async(req,res)=>{
  const post= req.body
  const result= await postsCollection.insertOne(post)
  res.send(result)
})

// post get 
app.get('/posts', async(req,res)=>{
  const email=req.query.email
  let query={}
  if(email){
    query={email:email}
  }
   
  const result= await postsCollection.find(query).toArray()
  res.send(result)
})

// post delete
app.delete('/posts/:id', async(req,res)=>{
  const id= req.params.id
  const query={_id: new ObjectId(id)}
  const result= await postsCollection.deleteOne(query)
  res.send(result)
})





    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);



app.get('/', (req, res) => {
  res.send(`Local Need Server App Running on ${port}`)
})
app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})