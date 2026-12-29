import re,os
S='/private/tmp/claude-501/s/419782113302/scratchpad/web/'; W=os.path.expanduser('~/Desktop/ShowMe-explore/website/'); old=open(S+'old/style.css').read(); L=old.split('\n'); src=open(S+'style.src.css').read()
def lines(a,b): i=next(k for k,l in enumerate(L) if l.startswith(a)); j=next(k for k,l in enumerate(L) if k>=i and l.startswith(b)); return '\n'.join(L[i:j+1])
masks=[l for l in L if re.match(r'\.(flower|sunburst|clover|sparkle|hourglass|ring)\{',l)]
def mask(n,d):
    u='url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 200 200%22%3E'+d.replace('<','%3C').replace('>','%3E').replace('"','%22').replace('#','%23')+'%3C/svg%3E") center/100% 100% no-repeat'
    return f'.{n}{{-webkit-mask:{u};mask:{u}}}'
masks.append(mask('pinwheel','<path d="M0 0A100 100 0 0 1 100 100H0ZM200 0A100 100 0 0 1 100 100V0ZM200 200A100 100 0 0 1 100 100H200ZM0 200A100 100 0 0 1 100 100V200Z"/>'))
src=src.replace('/*MASKS*/','\n'.join(masks)).replace('/*PHONE*/',lines('.card{','input[type=range]::-moz-range-thumb')).replace('/*FAQ*/',lines('summary{','.answers details p')).replace('/*GET*/',lines('.get{','.get li::marker')).replace('/*FOOT*/',lines('footer{','.foot a:hover').replace('footer{','footer{position:relative;'))
assert len(masks)==7,len(masks)
open(W+'style.css','w').write(src); print(len(src),len(masks))
