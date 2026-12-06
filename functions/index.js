const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getAuth} = require("firebase-admin/auth");
const {getDatabase, ServerValue} = require("firebase-admin/database");
const {defineSecret} = require("firebase-functions/params");

initializeApp({databaseURL:"https://pymods-default-rtdb.asia-southeast1.firebasedatabase.app"});
const db=getDatabase();
const REGION="asia-southeast1";
function requireAdmin(request){if(!request.auth || request.auth.token.admin!==true)throw new HttpsError("permission-denied","Administrator access required.");}
function cleanUsername(value){return String(value||"").trim().toLowerCase();}
function validateUsername(username){if(!/^[a-z0-9_]{3,24}$/.test(username))throw new HttpsError("invalid-argument","Username must be 3–24 characters: letters, numbers or underscore.");}
function syntheticEmail(username){return username+"@students.pymods.app";}
exports.createStudent=onCall({region:REGION},async request=>{
  requireAdmin(request);
  const username=cleanUsername(request.data.username),password=String(request.data.password||""),displayName=String(request.data.displayName||"").trim().slice(0,50);
  validateUsername(username);
  if(password.length<8)throw new HttpsError("invalid-argument","Password must be at least 8 characters.");
  const indexRef=db.ref("usernameIndex/"+username);
  if((await indexRef.get()).exists())throw new HttpsError("already-exists","That username is already taken.");
  let user;
  try{user=await getAuth().createUser({email:syntheticEmail(username),password,displayName:displayName||username,disabled:false});}
  catch(e){if(e.code==="auth/email-already-exists")throw new HttpsError("already-exists","Username is already registered.");throw new HttpsError("internal","Could not create the student account.");}
  const now=Date.now();
  try{
    const updates={};
    updates["usernameIndex/"+username]={uid:user.uid};
    updates["users/"+user.uid]={uid:user.uid,username,displayName:displayName||username,coins:0,progress:{},createdAt:now};
    await db.ref().update(updates);
  }catch(e){await getAuth().deleteUser(user.uid);throw new HttpsError("internal","Could not save student profile. Account creation was rolled back.");}
  return {uid:user.uid,username};
});
exports.adjustCoins=onCall({region:REGION},async request=>{
  requireAdmin(request);
  const username=cleanUsername(request.data.username),amount=Number(request.data.amount),reason=String(request.data.reason||"").trim().slice(0,120);
  validateUsername(username);
  if(!Number.isSafeInteger(amount)||amount===0||Math.abs(amount)>100000)throw new HttpsError("invalid-argument","Enter a whole-number coin change between -100000 and 100000, excluding zero.");
  if(!reason)throw new HttpsError("invalid-argument","A reason is required.");
  const index=(await db.ref("usernameIndex/"+username).get()).val();
  if(!index?.uid)throw new HttpsError("not-found","Student not found.");
  const balanceRef=db.ref("users/"+index.uid+"/coins");
  const tx=await balanceRef.transaction(current=>{const next=Number(current||0)+amount;return next<0?undefined:next;});
  if(!tx.committed)throw new HttpsError("failed-precondition","Student not found or balance cannot become negative.");
  const entry=db.ref("coinLedger/"+index.uid).push();
  await entry.set({amount,balanceAfter:tx.snapshot.val(),reason,by:request.auth.uid,createdAt:ServerValue.TIMESTAMP});
  return {balance:tx.snapshot.val()};
});
exports.listStudents=onCall({region:REGION},async request=>{
  requireAdmin(request);
  const snap=await db.ref("users").get(),data=snap.val()||{};
  const users=Object.entries(data).map(([uid,u])=>({uid,username:u.username||"",displayName:u.displayName||"",coins:Number(u.coins||0)})).sort((a,b)=>a.username.localeCompare(b.username));
  return {users};
});