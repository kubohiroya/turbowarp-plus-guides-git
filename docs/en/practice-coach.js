// SPDX-License-Identifier: MPL-2.0
// One prompt per unit, independent of the learner's text and stored answers.
window.gitCoach = (() => {
    const prompts=[
        'Look at "Git enabled" where you save, and at the name of the project that\'s open after you save.',
        'Open the original file and the copy. How many stars does each one have?',
        'Put the numbers before and after the change side by side. Does the number of stars match the goal?',
        'How many circles did the history gain after saving, and after committing?',
        'Compare the mark of the version you\'re looking at with the mark of the version you\'re working on.',
        'After you stopped playing the earlier version, did anything change in the project you\'re working on?',
        'Compare the last two circles of the history before and after restoring. Is the original record still there?',
        'Check where the branch started, and the name of the branch that moved after the change.',
        'Follow the lines back from the merged version, and check where the two ideas met.',
        'Put the shared original value next to the changes both people made. Whose purpose do you want to keep?',
        'Check the owner of the repository you cloned from, and the starting version on both devices.',
        'Which circles do the fetched origin/main and the main you\'re working on point to?',
        'Check the branch you sent and the branch that takes it in. Does the main line change when you only propose?',
        'Compare the letters of the approved version and the latest version. Have both people updated their own copies?',
        'Check separately what stays in the history and who you may show the assets to.',
        'Tell the sample from the project you work on, and compare the first and last scenes.',
        'Check that it\'s your own group\'s remote, and that both people have the same starting version and assets.',
        'Perform the scene after the line you rewrote, too. Does the record of the change stay after you restore?',
        'Play the scene whose picture you replaced. Does it fit the lines and sound effects?',
        'When two people touch the same scene, who edits first, and who checks it?',
        'Perform the branch that keeps the original ending and the branch that records the other ending.',
        'Tell the version you commented on from the fixed version. Which one did you look at when you checked again?',
        'Are both purposes of the two lines still there? Check that the conflict markers are gone, too.',
        'Once you\'ve fixed the first check error, perform it and see whether the line comes after the sound ends.',
        'Compare the tag of the version you shared with the current version. Which version is safe to go back to?'
    ];
    // Each row follows the three questions in questions.js.
    const checks=[
        ['Which words in the places to save tell you that you get a history?','Predict how many entries the history has right after getting ready, and right after the first commit.','Point to the project you go on editing, and to the copy that was made where you saved.'],
        ['Just save, then open the history. Is there a new circle?','If you open the file and the last commit, how many stars does each one have?','When you want to keep two files, where do you give the new name?'],
        ['Look for something in the diff besides the count you were asked to change.','If you cover the line that was taken away, what gap do you read?','If you were only asked to change the count, how many lines leave the diff when you put the gap back?'],
        ['Look at the list of what will be committed. Is the gap in there, too?','When you look for the reason for this change next week, which word will you search for?','Run it and check what happens when you get the last star.'],
        ['Which version matches both yesterday\'s date and time and the place that was changed?','If B and C have the same count, how many does the one before B have?','After you\'ve finished reading, check whether the code you\'re working on has changed.'],
        ['On which screen do you play it so that your current project stays as it is?','Close the separate player and look at the circle your branch points to.','You only played it as a test. Has the content of your working copy been replaced?'],
        ['Follow the history from the newest. Which version comes just before the one you restored?','If you want to take back the restore, where can you get your current work from?','On the confirmation screen, read both the count and the gap, and compare them with the version you want.'],
        ['What do you split first, so that the main line still runs even if the trial goes wrong?','When the trial got a new record, did the main marker move, too?','From where HEAD is, predict which branch the next commit will move.'],
        ['Just before you merge, read the name of the branch you\'re on.','If there\'s one straight path from the main line\'s circle to the tip of the trial, where does the branch marker move?','Go back from M along each line, and name the two circles.'],
        ['Hear why each person changed it, and decide on one value to keep.','If you stop the merge for now, where do the two original ideas stay?','Even in a project with no conflict markers, what mistakes might you find when you run it?'],
        ['From the owner\'s name, find a case where the project has the same name but goes to a different remote.','If you can\'t see your friend\'s commit on the remote, can you get it?','In the folder you received, go back as far as yesterday\'s version.'],
        ['Just after you record on your device, does the remote have the same circle? Compare with after the push.','Just after a fetch, which one moved, main or origin/main?','When you couldn\'t send, find the record that is only on the remote.'],
        ['Which steps and results do you tell the other person, so that they can see the same thing?','Check on the proposal screen that main is on the receiving end of the arrow.','Open the main line just after proposing, and see whether the number of stars has changed.'],
        ['Is the letter of the approved version the same as the latest one?','If there\'s a failed check next to the approval, what needs fixing?','Compare the letters of the remote and your own main before and after taking in the changes.'],
        ['If you only delete the text from the latest version, does it become unreadable in earlier versions, too?','After you set it to be ignored, what do you see when you open an earlier commit?','Read separately the promise to write the author\'s name, and who you may show it to.'],
        ['To keep the sample unchanged, which project do you work on?','Listen in order to the lines before and after Otohime hands over the box.','Compare not only the last picture but also the line that tells what was done with the box.'],
        ['When the projects have the same name, how much of the letters must match for the starting version to be the same?','Is the owner of the remote your group, or the original author?','Is the picture file in the asset list really in the other copy, too?'],
        ['Compare the length of the script before and after you rewrite the line.','Is the first line of the next scene the same as before the change?','Put the histories of the original and the copy side by side, and point to the one that gained a restoring record.'],
        ['Can you read the text on the new backdrop? Check the timing between the sound and the line, too.','If you keep the picture and replace only the sound, what difference do you hear?','To play it in another copy, what do you pass on along with the names of the assets?'],
        ['Write it so that even without the person in charge, anyone watching the performance can tell it\'s finished.','When should the person who edits the same scene later take in the earlier person\'s changes?','If someone else reads it later, can they tell why this scene is being changed?'],
        ['To compare only where the two endings differ, which version do you start from?','To keep the box closed, which picture is shown last?','Does the script have a way to take the audience\'s choice during the performance?'],
        ['Is the letter of the version you checked again the same as the one the author fixed?','Does the comment include all three: the scene, what you did, and the result you saw?','Perform it and see whether the picture means the same as the last words.'],
        ['After merging, how do you make sure both people have taken in the same version?','Rewrite it as one line that keeps both purposes.','After the conflict markers are gone, can you still load the script and perform it?'],
        ['In the version that passed the checks, does the next line come before the sound ends?','Which asset name is written in the first error?','Compare the letter being checked again with the commit that fixed it.'],
        ['Compare the version that the school festival tag points to with the letter of the latest version now.','With the permission you have now, who may you show it to?','If you get the project again from where it\'s shared, can you perform the version you went back to?']
    ];
    const prompt=(n,index)=>checks[n-1]?.[index]||prompts[n-1];
    function explain(host,n,index) {
        if (!host||!prompts[n-1])return;
        host.querySelector('.practice-tip')?.remove();
        const aside=document.createElement('span');
        aside.className='practice-tip';
        aside.textContent='Look back with Pura: '+prompt(n,index);
        host.append(aside);
    }
    return {prompt,explain};
})();
