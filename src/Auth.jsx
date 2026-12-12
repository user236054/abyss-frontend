import React from 'react';
import { useState } from 'react';
import { resume } from 'react-dom/server';

const Auth = () => {


const [public_key, setPublic_key] = useState('');
const [message, setMessage] = useState('')
const [error, setError] = useState('')
async function get_public_key(e) {
e.preventDefault()
let url = 'http://127.0.0.1:8000/api/users'

try {
let response = await fetch(url, {
method : 'POST',
headers : {
'content-type' : 'application/json',
'accept' : 'application/json',
},
body : JSON.stringify({
public_key : public_key
})
});
const result = await response.json()
//console.log(result)

if (!response.ok) {
    throw new Error(`Response status: ${setError(result.message)}`);
}
else {
setMessage(result.message)
}


}

catch(error) {
console.error(error.message);
}

}
    return (
        <div>
            <form action="" onSubmit={get_public_key} method="post">
            <textarea name="public_key" onChange={(e) => setPublic_key(e.target.value)} placeholder='Public Key...' id=""></textarea>
            
            <button type='submit'>Submit</button>
            </form>
            <p>{message}</p>
            <p>{error}</p>
        
        </div>
    );
};

export default Auth;