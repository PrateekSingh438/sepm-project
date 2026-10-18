const {z}=require('zod');
const rangeSchema=z.object({query:z.object({from:z.string().date().optional(),to:z.string().date().optional()})});
module.exports={rangeSchema};
