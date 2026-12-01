import sys, json, random

def generate_code():
    # 4 unique digits so deduction is super strategic and fun
    digits = random.sample('0123456789', 4)
    return ''.join(digits)

def evaluate_guess(secret, guess):
    secret = str(secret).strip()
    guess = str(guess).strip()
    if len(guess) != 4 or not guess.isdigit():
        return {"valid": False}
    
    exact = 0
    misplaced = 0
    badges = []
    for i in range(4):
        if guess[i] == secret[i]:
            exact += 1
            badges.append('🟩')
        elif guess[i] in secret:
            misplaced += 1
            badges.append('🟨')
        else:
            badges.append('⬛')
            
    return {
        "valid": True,
        "cracked": (exact == 4),
        "exact": exact,
        "misplaced": misplaced,
        "visual": ''.join(badges)
    }

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'gen'
    if cmd == 'gen':
        print(json.dumps({"code": generate_code()}))
    elif cmd == 'check':
        print(json.dumps(evaluate_guess(sys.argv[2], sys.argv[3])))
