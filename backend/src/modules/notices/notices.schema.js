const {z}=require('zod');
const createSchema=z.object({body:z.object({title:z.string().min(1),content:z.string().min(1)})});
module.exports={createSchema};
