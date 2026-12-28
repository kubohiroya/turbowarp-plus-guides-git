// SPDX-License-Identifier: MPL-2.0
window.gitRemotePractice=(()=>{
    const prepared=[['edit',8,50],['commit']];
    const sent=[...prepared,['push'],['actor',1]];
    const questions=[
        {
            setup:prepared.slice(0,1),op:'commit',
            prompt:'Pura changed to 8 stars. When Pura commits, where is record C made?',
            options:['Both in Pura\'s copy and on the remote','Only in Pura\'s copy'],correct:1,
            why:'A commit makes a record in your own copy. Pura is at C, and the remote and Moko are still at B.'
        },{
            setup:prepared,op:'push',
            prompt:'When Pura pushes C, does Moko\'s project change to 8 stars, too?',
            options:['Only the remote moves to C, and Moko still has 6 stars','Moko moves to C, too, and has 8 stars'],correct:0,
            why:'A push goes to the remote. C hasn\'t reached Moko\'s copy yet.'
        },{
            setup:sent,op:'fetch',
            prompt:'The remote is at C, and Moko is at B. What happens when Moko fetches?',
            options:['Moko\'s main moves to C','Only Moko\'s origin/main moves to C'],correct:1,
            why:'The dotted C is a record that has been fetched. The thick ring for main in Moko\'s copy is at B, and the project still has 6 stars.'
        },{
            setup:[...sent,['fetch']],op:'pull',
            prompt:'Moko has already fetched C. What happens when Moko pulls?',
            options:['Moko\'s main moves to C, with 8 stars','It\'s already fetched, so there are still 6 stars'],correct:0,
            why:'A pull takes the changes you got into your copy. Moko has no records of their own this time, so the thick ring moves from B to C.'
        },{
            mode:'behind',setup:[],op:'push',rejected:true,
            prompt:'The two people made different changes from B. What if Pura pushes D as it is?',
            options:['The push is rejected, and the remote stays at C','The remote combines C and D by itself'],correct:0,
            why:'Pura\'s D doesn\'t include C from the remote. The push stops so that the other person\'s record isn\'t lost.'
        },{
            mode:'behind',setup:[],op:'pull',
            prompt:'Moko changed to 8 stars, and Pura changed the gap to 40. What happens when Pura pulls?',
            options:['Pura\'s gap goes back to 50','Pura\'s copy gets E, with 8 stars and a gap of 40'],correct:1,
            why:'They changed different things, so both can be taken in. The parents of E are D and C. It hasn\'t been pushed yet, so the remote is at C.'
        }
    ];
    function example(index,after){
        const q=questions[index];
        const s=gitRemote.replay(q.mode||'sync',q.setup);
        if(after){
            try {gitRemote.apply(s,[q.op]);}
            catch(e){if(q.rejected&&e.message.startsWith('Can\'t push'))return s;throw e;}
            if(q.rejected)throw Error('The push should have been rejected.');
        }
        return s;
    }
    function describe([op,a,b]){
        if(op==='actor')return `Switch to ${gitRemote.names[a]}`;
        if(op==='edit'||op==='resolve')return `${op==='edit'?'Change':'Resolve the conflict'}: ${a} stars, gap ${b}`;
        return {commit:'Commit',discard:'Undo the changes',revert:'Record the content of B again',
            push:'Push (send)',fetch:'Fetch (get)',pull:'Pull (get and merge)',pr:'Make a proposal',
            request:'Ask for a fix',approve:'Check again and approve',merge:'Merge into main',main:'Back to main',
            test:'Check the remote',deploy:'Publish the checked version'}[op];
    }
    return {questions,example,describe};
})();
