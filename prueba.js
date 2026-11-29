require('dotenv').config();
const mysql=require('mysql2/promise'),fs=require('fs');
(async()=>{
  for(const usarCA of [true,false]){
    try{
      const ssl={minVersion:'TLSv1.2'};
      if(usarCA) ssl.ca=fs.readFileSync(process.env.DB_CA_FILE||'./ca.pem','utf8');
      const c=await mysql.createConnection({host:process.env.DB_HOST,port:+process.env.DB_PORT||4000,
        user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,ssl,connectTimeout:8000});
      const [t]=await c.query('SHOW TABLES');
      console.log('Con ca.pem:',usarCA,'-> OK,',t.length,'tablas');
      await c.end();
    }catch(e){console.log('Con ca.pem:',usarCA,'-> ERROR',e.code,e.message)}
  }
})();