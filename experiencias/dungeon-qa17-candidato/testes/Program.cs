using System;using System.Collections.Generic;using System.Linq;using System.Text.Json;using RipMod;
class T{
 static int checks;static void C(bool ok,string tag){if(!ok)throw new Exception(tag);Console.WriteLine("PASS "+tag);checks++;}
 static void Main(){
  C(Q17Rules.HP(Q17Rules.Mutant,80)==160,"Mutant HP x2");C(Q17Rules.HP(Q17Rules.Dragon,120)==1200,"Dragon HP x10");C(Q17Rules.HP(Q17Rules.Scrap,20)==20,"Scrap base untouched");
  C(Q17Rules.XP(Q17Rules.Hay)==3&&Q17Rules.Gold(Q17Rules.Hay)==3,"Hay XP/gold x3");C(Q17Rules.XP(Q17Rules.Dragon)==10&&Q17Rules.Gold(Q17Rules.Dragon)==10,"Dragon XP/gold x10");C(Q17Rules.XP(Q17Rules.Cat)==2&&Q17Rules.Gold(Q17Rules.Cat)==1,"Cat XP2 gold native");
  C(Q17Rules.XP(Q17Rules.Titan)==5&&Q17Rules.Gold(Q17Rules.Titan)==5,"Titan configurable initial xp/gold x5");
  C(Q17Rules.Reward(17,3)==51&&Q17Rules.Reward(17,10)==170&&Q17Rules.Reward(17,1)==17,"one multiplication for exact base");
  bool over=false;try{Q17Rules.Reward(int.MaxValue,10);}catch(OverflowException){over=true;}C(over,"overflow rejected, no silent reward wrapping");
  var j=new Dictionary<string,int>();string k="campaign/spawner/day1";int paid=0;
  for(int s=0;s<4;s++){C(Q17Rules.TryClaim(k,s,j,out var next),"claim stage "+s);j=JsonSerializer.Deserialize<Dictionary<string,int>>(JsonSerializer.Serialize(next))!;paid+=Q17Rules.Reward(17,3);C(!Q17Rules.TryClaim(k,s,j,out _),"reload duplicate refused stage "+s);C(Q17Rules.NextHay(s)==(s<3),"only three escapes stage "+s);}
  C(paid==204&&j[k]==4&&!Q17Rules.TryClaim(k,4,j,out _),"four stages total, cap");C(!Q17Rules.TryClaim(k,1,new(),out _),"cannot skip stage");C(!Q17Rules.TryClaim(null,0,j,out _),"invalid save identity refuses");C(Q17Rules.TryClaim("campaign/spawner/day2",0,j,out _),"next day new natural chain");C(Q17Rules.TryClaim("campaign2/spawner/day1",0,j,out _),"different campaign separate state");
  C(Q17Rules.InCone(1,4,6,.85),"head arc center hit");C(!Q17Rules.InCone(-1,3,6,.85),"behind head no hit");C(!Q17Rules.InCone(.84,2,6,.85),"outside angle no hit");C(!Q17Rules.InCone(1,6.01,6,.85),"outside range no hit");C(!Q17Rules.InCone(1,0,6,.85),"zero distance contact no global hit");
  C(Q17Rules.MaxCargo==4,"train finite capacity 4");C(!Q17Rules.CanAttackTrain(false,true),"train no attack transporting");C(!Q17Rules.CanAttackTrain(false,false),"train no attack before successful delivery");C(Q17Rules.CanAttackTrain(true,false),"train attack only after successful unload");
  C(!Q17Rules.AbortTransport(true,true,true,3,20),"transport active valid");C(Q17Rules.AbortTransport(true,true,true,21,20),"timeout release");C(Q17Rules.AbortTransport(false,true,true,3,20),"enemy death release");C(Q17Rules.AbortTransport(true,false,true,3,20),"invalid room release");C(Q17Rules.AbortTransport(true,true,false,3,20),"cargo death release");
  var graph=new Dictionary<int,(int,double)[]>{{0,new[]{(1,1d),(2,20d)}},{1,new[]{(2,1d),(3,2d)}},{2,Array.Empty<(int,double)>()},{3,Array.Empty<(int,double)>()},{4,new[]{(0,1d)}}};var d=EnderRoute.Costs(0,x=>graph[x],x=>x);C(!d.ContainsKey(4)&&d[2]==2,"Ender regression native graph semantics");C(EnderRule.Vida(20)==100&&EnderRule.Damage()==0,"Ender 5x HP, zero damage");C(EnderRoute.Choose(d,x=>x,x=>x!=0,out var n)&&n==3,"Ender farthest connected");C(!EnderRule.FirstValidHit(true,true,true,false,1),"Ender first hit once");
  double factor=Q17Rules.DragonFactor(20,12,18,4,4,3,5,3);
  C(factor>0&&factor<.3,"dragon conservative constrained fit scale");
  double desired=10;double first=Q17Rules.AbsoluteScale(desired,factor),second=Q17Rules.AbsoluteScale(desired,factor);
  C(first==second&&first>0,"repeated fit from immutable scale idempotent, not cumulative");
  C(Q17Rules.DragonFactor(4,2,4,4,4,4,4,5)==1,"dragon exact 10x kept when room ample");
  C(Q17Rules.DragonFactor(4,2,4,0,4,4,4,5)==0,"edge spawn no legal width");
  C(Q17Rules.DragonFactor(double.NaN,2,4,4,4,4,4,5)==0,"invalid bounds no fit");
  C(Q17Rules.DragonFits(1,0,1,4,3,4,0,0,0,5,3,5),"recentered bounds legal");
  C(!Q17Rules.DragonFits(-.2,0,1,4,3,4,0,0,0,5,3,5),"false edge limits rejected");
  C(!Q17Rules.DragonFits(1,0,1,4,3.5,4,0,0,0,5,3,5),"excess height rejected");
  C(!Q17Rules.DragonFits(1,0,1,double.NaN,3,4,0,0,0,5,3,5),"nonfinite world bound rejected");
  C(Q17Rules.PatrolCandidate(2,true,true),"patrol finite validated reachable waypoint");
  C(!Q17Rules.PatrolCandidate(2,false,true)&&!Q17Rules.PatrolCandidate(2,true,false),"patrol refuses blocked or unreachable");
  C(!Q17Rules.PatrolCandidate(.2,true,true)&&!Q17Rules.PatrolCandidate(double.PositiveInfinity,true,true),"patrol refuses trivial/invalid position");
  Console.WriteLine($"{checks}/{checks} checks; pure kernel only, runtime not claimed");
 }
}

