import { describe, it, expect } from 'vitest';
import { singleOrderTotal, validateSingleOrder, findServiceNumber, commentLines, serviceCategory, type SingleService } from '../lib/single-order';
import { detectService } from '../../supabase/functions/_shared/service-classification';
const service = {id:'test',service_no:1005,name:'Instagram Views',category:'Instagram Views',platform:'Instagram',price_per_k:10,min_quantity:100,max_quantity:100000,is_active:true} as SingleService;
describe('Single Order rules',()=>{
 it('₹10 per 1000 for 2500 costs ₹25',()=>expect(singleOrderTotal(2500,10)).toBe(25));
 it('1005 selects website service number, not provider number',()=>expect(findServiceNumber([service],'1005')?.id).toBe('test'));
 it('accepts #1005',()=>expect(findServiceNumber([service],'#1005')?.service_no).toBe(1005));
 it('rejects quantity below service minimum',()=>expect(validateSingleOrder(service,'https://instagram.com/p/test',99,10000)).toMatch(/Quantity/));
 it('rejects quantity above service maximum',()=>expect(validateSingleOrder(service,'https://instagram.com/p/test',100001,10000)).toMatch(/Quantity/));
 it('accepts service limits exactly',()=>expect(validateSingleOrder(service,'https://instagram.com/p/test',100,10000)).toBeNull());
 it('rejects insufficient funds',()=>expect(validateSingleOrder(service,'https://instagram.com/p/test',2500,24)).toBe('Insufficient wallet balance'));
 it('one nonempty line is one comment',()=>expect(commentLines('Hello\n\nNice post\r\n Great ')).toEqual(['Hello','Nice post','Great']));
 it('detects Instagram Views during import',()=>expect(detectService('Instagram Video Views')).toEqual({platform:'Instagram',category:'Instagram Views'}));
 it('detects custom comments',()=>expect(serviceCategory('Instagram Custom Comments')).toBe('Custom'));
});
