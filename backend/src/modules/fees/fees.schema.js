const {z}=require('zod');
const createSchema=z.object({body:z.object({studentId:z.number().int().positive(),feeType:z.enum(['HOSTEL','MESS','FINE']),amount:z.number().positive(),dueDate:z.string().date(),description:z.string().optional()})});
const idSchema=z.object({params:z.object({id:z.coerce.number().int().positive()})});
const paymentSchema=z.object({params:z.object({id:z.coerce.number().int().positive()}),body:z.object({amount:z.number().positive(),method:z.string().min(1)})});
module.exports={createSchema,idSchema,paymentSchema};
