"""Evidence-bounded campus retrieval and idempotent simulated mission ledger."""
import json,math,re,time
from collections import Counter
from contextlib import closing
from members import Problem
from catalog import Invalid
from provider67 import Model67

ALIASES={'p22':['图书馆','借书','智慧学术中心'],'p12':['食堂','吃饭','餐厅','生活超市'],'p23':['体育馆','篮球','羽毛球'],'p24':['运动场','南操场'],'p25':['北操场'],'p27':['校医院','医务室'],'p29':['南门','校门'],'p15':['望远楼','智慧课堂']}
LIVE=re.compile(r'实时|现在.*(?:开门|开放|营业|人数|座位|价格)|今天.*(?:课表|开放|营业)|电话|宿舍分配|学费|收费|校车时刻')
ROUTE=re.compile(r'路线|导航|怎么(?:走|去)|带我去|前往|^去|从.+到|距离|多远|最近')
NEAR=re.compile(r'最近|附近|周围')
def tokenize(s):
    s=re.sub(r'[^\w一-鿿]','',s.lower())
    return [s[i:i+2] for i in range(max(0,len(s)-1))]+([s] if len(s)==1 else [])
class Retrieval:
    def __init__(self,records):
        self.records=records
        self.counts=[Counter(tokenize(' '.join([r['title'],r['text'],*r['tags'],*ALIASES.get(r['id'],[])]))) for r in records]
        self.df=Counter(k for counts in self.counts for k in counts)
        self.avg=sum(sum(c.values()) for c in self.counts)/max(1,len(self.counts))
    def search(self,q,limit=4):
        terms=set(tokenize(q));n=len(self.records);rows=[]
        for r,c in zip(self.records,self.counts):
            exact=[s for s in [r['title'],*r['tags'],*ALIASES.get(r['id'],[])] if len(s)>=2 and s in q]
            score=5*len(exact)
            for word in terms:
                freq=c[word]
                if freq:score+=math.log(1+(n-self.df[word]+.5)/(self.df[word]+.5))*freq*2.2/(freq+1.2*(.25+.75*sum(c.values())/max(1,self.avg)))
            if score>0:rows.append((score,r))
        return [r for score,r in sorted(rows,key=lambda x:(-x[0],x[1]['id']))[:limit] if score>=1.8]
    def answer(self,q,current=None):
        if not isinstance(q,str) or not 1<=len(q.strip())<=120:raise Invalid('请输入1至120字的问题')
        q=q.strip();current=current if isinstance(current,str) and re.fullmatch(r'p[0-9]{2}',current) else None
        matches=self.search(q);refs=[]
        def add(r):
            if r and r['id'] not in {x['id'] for x in refs}:refs.append({k:r[k] for k in ('id','title','source','href')})
        if LIVE.search(q):
            r=next(r for r in self.records if r['id']=='safety');add(r)
            return dict(intent='unknown_live',answer='我没有可信的实时校园数据。实际信息请查看学校官方通知或现场确认。',citations=refs,tools=['knowledge.search','boundary.check'],action=None)
        if ROUTE.search(q):
            hits=[]
            for r in self.records:
                if not r['id'].startswith('p'):continue
                words=[w for w in [r['title'],*ALIASES.get(r['id'],[])] if w in q]
                if words:hits.append((min(q.index(w) for w in words),-max(map(len,words)),r))
            hits=sorted(hits,key=lambda row:(row[0],row[1],row[2]['id']))
            ids=[r['id'] for _,_,r in hits]
            if NEAR.search(q):
                candidates=list(dict.fromkeys(ids or [r['id'] for r in matches if r['id'].startswith('p')]))
                for r in matches[:2]:add(r)
                return dict(intent='nearby',answer='我会根据模拟校园步道计算候选设施的步行距离。',citations=refs,tools=['knowledge.search','route.rank'],action={'kind':'nearby','from':current,'candidates':candidates})
            if ids:
                for _,_,r in hits:add(r)
                return dict(intent='route',answer='已识别校园地点，接下来由实际步行路网计算路线。',citations=refs,tools=['place.resolve','route.plan'],action={'kind':'route','from':ids[0] if len(ids)>1 else current,'to':ids[-1],'stops':ids})
        if not matches:return dict(intent='unknown',answer='知识库没有足够依据回答这个问题，请换成校园地点、导航、模拟任务或联机玩法。',citations=[],tools=['knowledge.search'],action=None)
        top=matches[0];add(top)
        return dict(intent='knowledge',answer=top['title']+'：'+top['text'],citations=refs,tools=['knowledge.search'],action=None)

class Coach67:
    def __init__(self,members,social,assets):
        self.members,self.social=members,social
        self.catalog=json.loads(assets['/missions67.json'])
        self.missions={m['id']:m for m in self.catalog}
        self.model=Model67()
        self.retrieval=Retrieval(json.loads(assets['/knowledge67.json']))
        with closing(members.connect()) as db:
            db.execute("CREATE TABLE IF NOT EXISTS mission67(owner INTEGER NOT NULL REFERENCES members, mission TEXT NOT NULL, completed INTEGER NOT NULL, PRIMARY KEY(owner,mission))")
    def state(self,db,uid):
        done={r[0]:r[1] for r in db.execute('SELECT mission,completed FROM mission67 WHERE owner=?',(uid,)) if r[0] in self.missions}
        score=sum(self.missions[m]['points'] for m in done)
        return {'completed':done,'points':score,'level':1+score//50,'catalog':self.catalog}
    def handle(self,action,header,data):
        if action=='coach67-status':return {'modelAvailable':self.model.enabled}
        if action=='coach67':
            question=data.get('question')
            result=self.retrieval.answer(question,data.get('current'))
            if data.get('useModel') is True and self.model.enabled and result['intent']=='knowledge':
                with closing(self.members.connect()) as db:uid=self.social.uid(db,header)
                selected=self.model.pick(uid,question,self.retrieval.search(question))
                if selected:
                    result['answer']=selected['title']+'：'+selected['text']
                    result['citations']=[{k:selected[k] for k in ('id','title','source','href')}]
                    result['tools'].append('model.rerank')
                else:result['tools'].append('model.fallback')
            return result
        with closing(self.members.connect()) as db,db:
            db.execute('BEGIN IMMEDIATE')
            uid=self.social.uid(db,header)
            if action=='mission67-claim':
                mid=data.get('id');item=self.missions.get(mid) if isinstance(mid,str) else None
                if not item or data.get('kind')!=item['kind']:raise Invalid('无效任务')
                state=self.state(db,uid)
                if not all(key in state['completed'] for key in item['before']):raise Problem(409,'请先完成前置任务')
                db.execute('INSERT OR IGNORE INTO mission67 VALUES(?,?,?)',(uid,mid,int(time.time())))
            return self.state(db,uid)
