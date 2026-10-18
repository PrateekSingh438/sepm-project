const repo=require('./reports.repository');
/** Returns capacity and bed counts by hostel. */
async function occupancy(){return repo.occupancy()}
/** Counts meal attendance across a date range. */
async function messCount(query){return repo.messCount(query.from,query.to)}
/** Returns pending balances grouped by student. */
async function defaulters(){return repo.defaulters()}
/** Counts leave decisions created during a date range. */
async function leaveSummary(query){return repo.leaveSummary(query.from,query.to)}
module.exports={occupancy,messCount,defaulters,leaveSummary};
